export interface ProfileLink {
  id: string
  label: string
  handle: string
  url: string
}

export const profile = {
  name: 'Sadegh Taherifar',
  role: 'Full-stack developer',
  location: 'Iran',
  bio: 'I build web platforms with Laravel, Nuxt and Electron. StackPilot started after a local MySQL database was corrupted one too many times, so it is designed around one idea: your data should survive crashes, port conflicts and power cuts.',
  githubUser: 'sadeghtaheryfar',
  links: [
    { id: 'github', label: 'GitHub', handle: '@sadeghtaheryfar', url: 'https://github.com/sadeghtaheryfar' }
  ] as ProfileLink[]
}

export const repoUrl = 'https://github.com/sadeghtaheryfar/stackpilot'
