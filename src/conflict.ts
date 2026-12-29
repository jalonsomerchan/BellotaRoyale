export type Snapshot<T> = { revision: number; p: T; dirty: boolean }
export function reconcile<T>(
  local: Snapshot<T>,
  remote: { revision: number; profile: T | null },
  keepLocal: () => boolean,
) {
  if (!remote.profile || remote.revision === local.revision) return local
  if (local.dirty && keepLocal()) return { ...local, revision: remote.revision }
  return { revision: remote.revision, p: remote.profile, dirty: false }
}
