// Collision-resistant id that works in insecure (http) contexts too.
export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
