export function vectorSvg(xml) {
  const width = xml.match(/android:viewportWidth="([^"]+)"/)?.[1];
  const height = xml.match(/android:viewportHeight="([^"]+)"/)?.[1];
  if (!width || !height) throw new Error('Invalid vector dimensions');
  const attrs = text => Object.fromEntries([...text.matchAll(/android:(\w+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
  const color = (value, name) => {
    if (!value) return `${name}="none"`;
    if (!/^#[a-fA-F0-9]{6}(?:[a-fA-F0-9]{2})?$/.test(value)) throw new Error('Unsupported vector color');
    return value.length === 9 ? `${name}="#${value.slice(3)}" ${name}-opacity="${parseInt(value.slice(1, 3), 16) / 255}"` :
      `${name}="${value}"`;
  };
  let content = '';
  for (const [tag, name, text] of xml.matchAll(/<(\/?(?:path|group))\b([^>]*)>/g)) {
    if (name === '/group') { content += '</g>'; continue; }
    const a = attrs(text);
    if (name === 'group') {
      if (a.rotation || a.pivotX || a.pivotY) throw new Error('Unsupported vector rotation');
      content += `<g transform="translate(${a.translateX ?? 0} ${a.translateY ?? 0}) scale(${a.scaleX ?? 1} ${a.scaleY ?? 1})">`;
    } else {
      if (!a.pathData) throw new Error(`Missing vector path: ${tag}`);
      content += `<path d="${a.pathData}" ${color(a.fillColor, 'fill')} ${color(a.strokeColor, 'stroke')}` +
        ` stroke-width="${a.strokeWidth ?? 0}" stroke-linecap="${a.strokeLineCap ?? 'butt'}"` +
        ` fill-rule="${a.fillType === 'evenOdd' ? 'evenodd' : 'nonzero'}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${content}</svg>\n`;
}
