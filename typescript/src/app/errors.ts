export const describeError = (caught: unknown): string => (caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught));
