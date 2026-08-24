export function tokenize(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
}

export function joinWords(words: string[]): string {
  return words.join(' ');
}
