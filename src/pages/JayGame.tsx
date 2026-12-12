import { useState } from "react";

const DEFAULT_PLAY_URL = "https://cdn.phi.me.uk/JayGame/JayGame.html";
const DEFAULT_WINDOWS_URL = "https://cdn.phi.me.uk/jayfiles/windows/JayGame.zip";
const DEFAULT_ANDROID_URL = "https://cdn.phi.me.uk/jayfiles/android/JayGame.apk";
export default function JayGame() {
  const [isPlaying, setIsPlaying] = useState(false);

  const playUrl = (import.meta.env.VITE_JAYGAME_PLAY_URL as string | undefined) ?? DEFAULT_PLAY_URL;
  const windowsUrl =
    (import.meta.env.VITE_JAYGAME_WINDOWS_URL as string | undefined) ?? DEFAULT_WINDOWS_URL;
  const androidUrl =
    (import.meta.env.VITE_JAYGAME_ANDROID_URL as string | undefined) ?? DEFAULT_ANDROID_URL;

  return (
    <main id="main-site" className={isPlaying ? 'jay-player' : 'labs-page jay'}>
      {!isPlaying && <h1 className="CenterTitle">Jay Game</h1>}
      <div className="jay-links">
        <button
          type="button"
          onClick={() => setIsPlaying(true)}
          aria-pressed={isPlaying}
        >
          Play in browser
        </button>

        <a href={windowsUrl} rel="noopener noreferrer">
          Download (Windows)
        </a>

        <a href={androidUrl} rel="noopener noreferrer">
          Download (Android)
        </a>
      </div>

      {isPlaying ? (
        <div style={{ flex: 1, minHeight: 0 }}>
          <iframe
            src={playUrl}
            style={{ width: "100%", height: "100%", border: "1px solid rgba(255,215,0,0.35)" }}
            title="Jay Game"
            allow="fullscreen; autoplay; gamepad"
          />
        </div>
      ) : null}
    </main>
  );
}
