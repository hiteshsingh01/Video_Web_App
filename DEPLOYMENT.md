# Midea Downloader - Deployment Documentation

This document provides step-by-step instructions for deploying, migrating, and configuring the Midea Downloader across various hosting environments.

---

## 1. Environment Configurations (.env)

The system is fully controlled via standard environment variables. The following keys must be defined in your environment or within a `.env` file at the project root.

| Environment Variable | Description | Recommended Production Value |
| :--- | :--- | :--- |
| `NODE_ENV` | Application mode | `production` |
| `PORT` | Public port of the server | `3000` |
| `DATABASE_URL` | PostgreSQL Connection URL with schema parameter | `postgresql://user:pass@host:5432/db?schema=public` |
| `JWT_SECRET` | JWT token signature key | High-entropy random key (at least 32 chars) |
| `REDIS_URL` | Connection URL for Redis Queue & Cache | `redis://host:6379` |
| `ENABLE_DEV_SEED` | Toggles developer seeding & quick-access bypass | `false` (Strictly disabled in production) |
| `APP_URL` | Base URL of the deployed application | `https://your-domain.com` |
| `GEMINI_API_KEY` | Optional Google Gemini key for metadata enrichment | Secure API Key (from Google AI Studio) |

---

## 2. Local Development

### Prerequisites
* Node.js v20 or newer
* PostgreSQL database instance running locally or remotely
* Redis instance running locally or remotely

### Setup & Startup Steps
1. **Clone & Install Dependencies:**
   ```bash
   npm install
   ```
2. **Apply Database Migrations:**
   ```bash
   npx prisma db push
   ```
3. **Run Dev Server:**
   ```bash
   npm run dev
   ```
   The dev server will be accessible at `http://localhost:3000`.

---

## 3. Docker Compose Deployment

The simplest way to deploy the entire stack (App, PostgreSQL, Redis) with persistent storage and internal networks.

### Commands
1. **Build and start the container stack:**
   ```bash
   docker compose up -d --build
   ```
2. **Perform Prisma migrations in the running container:**
   ```bash
   docker compose exec app npx prisma db push
   ```
3. **Check health & container status:**
   ```bash
   docker compose ps
   ```
4. **Stop the stack:**
   ```bash
   docker compose down
   ```

---

## 4. Kubernetes Deployment (Future-Ready)

To deploy to a Kubernetes cluster, utilize the manifests below.

### Manifest Configuration (`zarek-k8s.yaml`)
Create a manifest file containing standard Deployments, Services, and persistent Volume Claims:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: zarek-postgres-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: zarek-postgres
spec:
  replicas: 1
  selector:
    matchLabels:
      app: zarek-postgres
  template:
    metadata:
      labels:
        app: zarek-postgres
    spec:
      containers:
        - name: postgres
          image: postgres:15-alpine
          env:
            - name: POSTGRES_USER
              value: postgres
            - name: POSTGRES_PASSWORD
              value: postgres
            - name: POSTGRES_DB
              value: zarek_db
          ports:
            - containerPort: 5432
          volumeMounts:
            - mountPath: /var/lib/postgresql/data
              name: postgres-storage
      volumes:
        - name: postgres-storage
          persistentVolumeClaim:
            claimName: zarek-postgres-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: zarek-postgres-service
spec:
  ports:
    - port: 5432
  selector:
    app: zarek-postgres
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: zarek-redis
spec:
  replicas: 1
  selector:
    matchLabels:
      app: zarek-redis
  template:
    metadata:
      labels:
        app: zarek-redis
    spec:
      containers:
        - name: redis
          image: redis:7-alpine
          ports:
            - containerPort: 6379
---
apiVersion: v1
kind: Service
metadata:
  name: zarek-redis-service
spec:
  ports:
    - port: 6379
  selector:
    app: zarek-redis
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: zarek-app
spec:
  replicas: 2
  selector:
    matchLabels:
      app: zarek-app
  template:
    metadata:
      labels:
        app: zarek-app
    spec:
      containers:
        - name: app
          image: yourregistry.azurecr.io/zarek-app:latest
          env:
            - name: NODE_ENV
              value: "production"
            - name: PORT
              value: "3000"
            - name: DATABASE_URL
              value: "postgresql://postgres:postgres@zarek-postgres-service:5432/zarek_db?schema=public"
            - name: REDIS_URL
              value: "redis://zarek-redis-service:6379"
            - name: JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: zarek-secrets
                  key: jwt-secret
          ports:
            - containerPort: 3000
          readinessProbe:
            httpGet:
              path: /api/auth/config
              port: 3000
            initialDelaySeconds: 15
            periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: zarek-app-service
spec:
  type: LoadBalancer
  ports:
    - port: 80
      targetPort: 3000
  selector:
    app: zarek-app
```

### Application Command
```bash
# Create namespace or apply secrets first
kubectl create secret generic zarek-secrets --from-literal=jwt-secret="YOUR_SECURE_JWT_SECRET"

# Deploy manifests
kubectl apply -f zarek-k8s.yaml
```

---

## 5. Azure Deployment (Future-Ready)

To host on Azure, the recommended pattern is using **Azure Container Apps** or **Azure App Service (Web App for Containers)** combined with managed database services.

### Recommended Azure Architecture
* **Database:** Azure Database for PostgreSQL (Flexible Server)
* **Cache & Queue:** Azure Cache for Redis
* **Compute:** Azure Container Apps
* **Private Network:** VNet integration between Container Apps, PostgreSQL, and Redis for maximum network security.

### Deploy Steps using Azure CLI
1. **Create Resource Group:**
   ```bash
   az group create --name rg-zarek-prod --location eastus
   ```
2. **Create Container Registry:**
   ```bash
   az acr create --resource-group rg-zarek-prod --name acrzarekprod --sku Basic
   ```
3. **Build & Push Image to ACR:**
   ```bash
   az acr build --registry acrzarekprod --image zarek-app:latest .
   ```
4. **Create Container App Environment:**
   ```bash
   az containerapp env create --name env-zarek-prod --resource-group rg-zarek-prod --location eastus
   ```
5. **Deploy Container App:**
   ```bash
   az containerapp create \
     --name zarek-app \
     --resource-group rg-zarek-prod \
     --environment env-zarek-prod \
     --image acrzarekprod.azurecr.io/zarek-app:latest \
     --target-port 3000 \
     --ingress external \
     --env-vars NODE_ENV=production PORT=3000 DATABASE_URL="<Azure-Postgres-URL>" REDIS_URL="<Azure-Redis-URL>" JWT_SECRET="<Your-Secret>" ENABLE_DEV_SEED=false APP_URL="https://zarek-app.azurecontainerapps.io"
   ```

---

## 6. Common Troubleshooting

### PostgreSQL Connection Failures
* **Error:** `PrismaClientInitializationError: Can't reach database server...`
* **Fix:** 
  1. Ensure the PostgreSQL host is accessible.
  2. If using Docker Compose, ensure the `db` service is healthy and the `DATABASE_URL` uses the service hostname `db` instead of `localhost`.
  3. Verify security groups / firewalls allow connection on port `5432`.

### Redis Downloader Inactivity
* **Error:** `[QueueManager] Synchronization failed` or jobs remain queued.
* **Fix:** 
  1. Verify the Redis service is active (`redis-cli ping` returns `PONG`).
  2. Check that `REDIS_URL` uses the correct address (`redis` host in Compose).
  3. On systems where Redis is offline, the downloader gracefully degrades to local fallback; verify fallback warnings in server console logs.

### Missing ffmpeg binary
* **Error:** FFmpeg wrap executable not found.
* **Fix:** Ensure `ffmpeg` is installed on your server host or runner image. The provided production Dockerfile already pre-installs `ffmpeg`.
