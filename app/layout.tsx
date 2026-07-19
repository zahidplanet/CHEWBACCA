import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "CHEWBACCA",
  description: "Live translator for one very vocal dog",
};

/**
 * Theme boot — runs before paint so there is no flash of the wrong mode.
 * Order (FLUXE 003 rule M4): explicit choice (fx-theme cookie) → OS preference
 * → ambient default (Porcelain by day, Void after dusk: 19:00–07:00 local).
 */
const themeBoot = `
(function () {
  try {
    var m = document.cookie.match(/(?:^|; )fx-theme=(dark|light)/);
    var t = m ? m[1] : null;
    if (!t) {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        t = "dark";
      } else {
        var h = new Date().getHours();
        t = (h >= 19 || h < 7) ? "dark" : "light";
      }
    }
    document.documentElement.dataset.theme = t;
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500&family=IBM+Plex+Mono:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
