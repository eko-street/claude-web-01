export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { default: configPromise } = await import('./payload.config')
    await configPromise
  }
}
