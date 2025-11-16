import prettier from 'prettier/standalone'
import * as prettierPluginBabel from 'prettier/plugins/babel'
import * as prettierPluginEstree from 'prettier/plugins/estree'

export type FormatResult =
  | { ok: true; formatted: string; mode: string }
  | { ok: false; error: string }

export const sampleInput = `{
  // Paste or type JSON or object-like data here
  userId: 123,
  name: 'Jane Doe',
  settings: { theme: 'dark', notifications: true },
  items: [
    { id: 1, title: 'First' },
    { id: 2, title: 'Second' },
  ],
}`

export const sampleDiffLeft = `{
  id: 12345,
  name: 'Jane Doe',
  email: 'jane.doe@example.com',
  settings: {
    theme: 'dark',
    language: 'en-US',
  },
}`

export const sampleDiffRight = `{
  id: 12345,
  name: 'Jane A. Doe',
  email: 'jane.doe@example.com',
  settings: {
    theme: 'light',
    language: 'en-GB',
  },
  lastLoginAt: '2025-01-03T08:45:50Z',
}`

const plugins = [prettierPluginBabel, prettierPluginEstree] as unknown as any[]

export async function formatText(source: string): Promise<FormatResult> {
  const commonOptions = {
    plugins,
    tabWidth: 2,
    printWidth: 100,
    singleQuote: true,
    trailingComma: 'all' as const,
  }

  try {
    const formatted = await prettier.format(source, {
      ...commonOptions,
      parser: 'json',
    })
    return { ok: true, formatted, mode: 'JSON' }
  } catch {
    // ignore and try next strategy
  }

  try {
    const formatted = await prettier.format(source, {
      ...commonOptions,
      parser: 'json5',
    })
    return { ok: true, formatted, mode: 'JSON5' }
  } catch {
    // ignore and try next strategy
  }

  const trimmed = source.trim()
  if (!trimmed) {
    return { ok: true, formatted: '', mode: 'empty' }
  }

  const wrapper = `const __temp__ = ${trimmed}\n`

  try {
    const wrappedFormatted = await prettier.format(wrapper, {
      ...commonOptions,
      parser: 'babel',
    })

    const eqIndex = wrappedFormatted.indexOf('=')
    if (eqIndex !== -1) {
      let rhs = wrappedFormatted.slice(eqIndex + 1).trim()
      if (rhs.endsWith(';')) {
        rhs = rhs.slice(0, -1).trimEnd()
      }
      return { ok: true, formatted: `${rhs}\n`, mode: 'JS object-like' }
    }

    return { ok: true, formatted: wrappedFormatted, mode: 'JS snippet' }
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Unknown formatting error'
    return { ok: false, error: message }
  }
}

