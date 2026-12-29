// Eagerly inlined WebP sprite registry so 3D passengers, gate agents, airport props,
// and cartoon airliners render instantly with zero external fetch failures.

const rawModules = import.meta.glob('../assets/sprites/**/*.webp', {
  eager: true,
  query: '?inline',
  import: 'default',
}) as Record<string, string>;

const byKey = new Map<string, string>();
for (const [path, dataUrl] of Object.entries(rawModules)) {
  // Normalize "../assets/sprites/passengers/a0.webp" -> "passengers/a0"
  const m = path.match(/sprites\/(.+)\.webp$/);
  if (m) byKey.set(m[1], dataUrl);
}

export function resolveSpriteUrl(key: string): string {
  // Accepts either "passengers/a0", "./passengers/a0.png", "props/prop_8", "staff/agent0", "fx/plane0"
  const clean = key
    .replace(/^\.\//, '')
    .replace(/\.(png|webp)$/i, '');
  return byKey.get(clean) ?? key;
}
