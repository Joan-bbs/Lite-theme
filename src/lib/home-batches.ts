// Public metric requests allow 64 series. Each node consumes two.
export async function homeBatches<T>(ids: string[], load: (batch: string[]) => Promise<T>, onFailure?: (error: unknown) => void): Promise<T[]> {
  const results: T[] = []
  for (let i = 0; i < ids.length; i += 24) {
    try {
      results.push(await load(ids.slice(i, i + 24)))
    } catch (error) {
      if (!onFailure) throw error
      onFailure(error)
    }
  }
  return results
}
