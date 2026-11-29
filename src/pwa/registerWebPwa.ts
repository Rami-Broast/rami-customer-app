import { Platform } from 'react-native';

/**
 * Make the web build installable with the app's own logo.
 *
 * Expo SDK 51's Metro web export does **not** emit a PWA manifest or any
 * apple-touch-icon from `app.json` — it writes only a `<title>`, a theme-color
 * meta and a `favicon.ico`. So "Add to Home Screen" had nothing to show: on
 * Android there was no manifest to install, and on iOS, with no
 * `apple-touch-icon`, Safari falls back to a screenshot of the page as the
 * icon — which is the "I can't find the logo" people hit.
 *
 * Overriding the generated `index.html` is not an option: Expo injects the app
 * bundle as a content-hashed `<script>` whose name changes every build, so a
 * hand-written HTML file would ship a stale script reference. Instead the
 * manifest and icons are static files under `public/` (copied to the web root),
 * and this function adds the `<head>` links at runtime. The install prompt and
 * the iOS Share sheet both read the DOM after the page has loaded, so injecting
 * on startup is enough.
 *
 * It is **web-only and best-effort**: a no-op on native (and anywhere without a
 * DOM), wrapped so a missing icon can never break app startup. Each tag is
 * added only if an equivalent is not already present, so it is safe to call
 * more than once and it never fights a tag Expo did emit.
 */
export function registerWebPwa(): void {
  const doc: Document | undefined =
    typeof document === 'undefined' ? undefined : document;
  if (Platform.OS !== 'web' || !doc) {
    return;
  }

  try {
    const head = doc.head;

    const ensureLink = (rel: string, href: string): void => {
      if (head.querySelector(`link[rel="${rel}"]`)) {
        return;
      }
      const link = doc.createElement('link');
      link.setAttribute('rel', rel);
      link.setAttribute('href', href);
      head.appendChild(link);
    };

    const ensureMeta = (name: string, content: string): void => {
      if (head.querySelector(`meta[name="${name}"]`)) {
        return;
      }
      const meta = doc.createElement('meta');
      meta.setAttribute('name', name);
      meta.setAttribute('content', content);
      head.appendChild(meta);
    };

    ensureLink('manifest', '/manifest.json');
    ensureLink('apple-touch-icon', '/apple-touch-icon.png');
    ensureMeta('apple-mobile-web-app-capable', 'yes');
    ensureMeta('mobile-web-app-capable', 'yes');
    ensureMeta('apple-mobile-web-app-title', 'Rami Broast');
    ensureMeta('apple-mobile-web-app-status-bar-style', 'default');
  } catch {
    // Best-effort: the PWA chrome is a nicety; never let it break the app.
  }
}
