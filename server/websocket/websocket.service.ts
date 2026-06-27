import { Server as HttpServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { AuthService } from "../auth/auth.service";

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  isAlive?: boolean;
}

export class WebSocketService {
  private static wss: WebSocketServer | null = null;
  private static clients: Map<string, AuthenticatedWebSocket[]> = new Map();

  /**
   * Initializes the WebSocket Server, bound to the same HTTP server port.
   */
  static init(server: HttpServer) {
    console.log("[WebSocket] Starting real-time service server...");
    this.wss = new WebSocketServer({ noServer: true });

    // Handle standard HTTP Upgrade requests securely
    server.on("upgrade", (request, socket, head) => {
      // Extract JWT from URL query parameters (e.g. ?token=xxxxx)
      const url = new URL(request.url || "", `http://${request.headers.host}`);
      const token = url.searchParams.get("token");

      if (!token) {
        console.warn("[WebSocket] Upgrade rejected: missing connection token.");
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      try {
        const payload = AuthService.verifyToken(token);
        this.wss?.handleUpgrade(request, socket, head, (ws) => {
          const authWs = ws as AuthenticatedWebSocket;
          authWs.userId = payload.userId;
          this.wss?.emit("connection", authWs, request);
        });
      } catch (err) {
        console.warn("[WebSocket] Upgrade rejected: invalid token validation.");
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
      }
    });

    this.wss.on("connection", (ws: AuthenticatedWebSocket) => {
      const userId = ws.userId;
      if (!userId) {
        ws.close(1008, "Policy Violation: Unauthenticated client");
        return;
      }

      ws.isAlive = true;

      // Track connection by userId
      if (!this.clients.has(userId)) {
        this.clients.set(userId, []);
      }
      this.clients.get(userId)?.push(ws);
      console.log(`[WebSocket] User ${userId} connected. Total active connections: ${this.clients.get(userId)?.length}`);

      // Setup keep-alive ping intervals
      ws.on("pong", () => {
        ws.isAlive = true;
      });

      ws.on("message", (message) => {
        // Handle incoming client messages if any, for now simple echo or commands
        try {
          const data = JSON.parse(message.toString());
          if (data.type === "ping") {
            ws.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
          }
        } catch {
          // Ignore invalid messages
        }
      });

      ws.on("close", () => {
        const connections = this.clients.get(userId) || [];
        const index = connections.indexOf(ws);
        if (index > -1) {
          connections.splice(index, 1);
        }
        if (connections.length === 0) {
          this.clients.delete(userId);
        } else {
          this.clients.set(userId, connections);
        }
        console.log(`[WebSocket] User ${userId} disconnected.`);
      });

      ws.on("error", (err) => {
        console.error(`[WebSocket] Error for User ${userId}:`, err.message);
      });
    });

    // Run active ping loops to prune dead connections
    setInterval(() => {
      this.wss?.clients.forEach((ws: AuthenticatedWebSocket) => {
        if (ws.isAlive === false) {
          console.log(`[WebSocket] Pruning dead connection for User ${ws.userId}`);
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    console.log("[WebSocket] Service successfully attached to primary HTTP stream.");
  }

  /**
   * Broadcasts an event to all connected clients.
   */
  static broadcast(event: string, payload: any) {
    if (!this.wss) return;
    const message = JSON.stringify({ event, payload, timestamp: Date.now() });
    this.clients.forEach((sockets) => {
      sockets.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(message);
        }
      });
    });
  }

  /**
   * Sends an event to all connections of a specific user.
   */
  static sendToUser(userId: string, event: string, payload: any) {
    const sockets = this.clients.get(userId);
    if (!sockets || sockets.length === 0) return;

    const message = JSON.stringify({ event, payload, timestamp: Date.now() });
    sockets.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  /**
   * Returns WebSocket service connection statistics.
   */
  static getStats() {
    let connectionCount = 0;
    this.clients.forEach((sockets) => {
      connectionCount += sockets.length;
    });

    return {
      initialized: this.wss !== null,
      activeUsers: this.clients.size,
      totalConnections: connectionCount,
    };
  }
}
