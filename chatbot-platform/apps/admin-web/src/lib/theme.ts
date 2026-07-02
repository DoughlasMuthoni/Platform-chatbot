import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface ThemeState {
  dark: boolean
  toggle: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      dark: false,
      toggle: () => {
        const next = !get().dark
        document.documentElement.setAttribute('data-bs-theme', next ? 'dark' : 'light')
        set({ dark: next })
      },
    }),
    { name: 'chatbot-theme', storage: createJSONStorage(() => localStorage) }
  )
)

export function applyStoredTheme() {
  const stored = localStorage.getItem('chatbot-theme')
  if (stored) {
    try {
      const parsed = JSON.parse(stored)
      if (parsed?.state?.dark) {
        document.documentElement.setAttribute('data-bs-theme', 'dark')
      }
    } catch {
      // ignore
    }
  }
}
