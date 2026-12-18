function parts(version) {
  if (typeof version !== 'string' || !/^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){0,3}$/.test(version))
    throw new Error('Invalid Chrome version');
  const numbers = version.split('.').map(Number);
  if (numbers.some(n => n > 65535) || !numbers.some(Boolean)) throw new Error('Invalid Chrome version');
  return numbers;
}

export function compareVersions(a, b) {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < 4; i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff) return Math.sign(diff);
  }
  return 0;
}
