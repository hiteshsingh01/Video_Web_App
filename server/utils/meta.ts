export function detectMeta(url: string) {
  let site = "custom";
  let category = "video";
  const lower = url.toLowerCase();

  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    site = "youtube";
    if (lower.includes("/shorts")) {
      category = "short";
    } else if (lower.includes("/playlist")) {
      category = "playlist";
    }
  } else if (lower.includes("tiktok.com")) {
    site = "tiktok";
    category = "short";
  } else if (lower.includes("vimeo.com")) {
    site = "vimeo";
  } else if (lower.includes("twitch.tv")) {
    site = "twitch";
    if (lower.includes("/clip") || lower.includes("/clips")) {
      category = "short";
    } else {
      category = "live";
    }
  } else if (lower.includes("soundcloud.com") || lower.includes("spotify.com")) {
    site = lower.includes("soundcloud") ? "soundcloud" : "spotify";
    category = "audio";
  } else if (lower.includes("instagram.com")) {
    site = "instagram";
    if (lower.includes("/reel")) {
      category = "short";
    }
  }

  return { site, category };
}

export function getYouTubeId(url: string): string | null {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}
