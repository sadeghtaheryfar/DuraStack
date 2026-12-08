import { Globe, Star, Mail, MapPin, ExternalLink, Briefcase } from 'lucide-react'
import { GithubIcon, InstagramIcon, TelegramIcon, XIcon } from '../components/brand'
import { profile, repoUrl, type ProfileLink } from '@shared/profile'
import { Button, Card } from '../components/ui'

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  github: GithubIcon,
  instagram: InstagramIcon,
  linkedin: Briefcase,
  telegram: TelegramIcon,
  x: XIcon,
  website: Globe,
  email: Mail
}

function LinkCard({ link }: { link: ProfileLink }): React.JSX.Element {
  const Icon = ICONS[link.id] ?? Globe
  return (
    <button
      onClick={() => void window.stackpilot.openExternal(link.url)}
      className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-500/50 hover:shadow-lg hover:shadow-brand-500/10 dark:border-white/[0.07] dark:bg-white/[0.03]"
    >
      <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500/15 to-teal-glow/15 text-brand-600 dark:text-brand-400">
        <Icon className="size-5" />
      </span>
      <span className="flex-1">
        <span className="block font-medium text-slate-900 dark:text-white">{link.label}</span>
        <span className="block text-sm text-slate-500">{link.handle}</span>
      </span>
      <ExternalLink className="size-4 text-slate-400 opacity-0 transition group-hover:opacity-100" />
    </button>
  )
}

export function Developer(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden">
        <div className="h-36 bg-gradient-to-br from-brand-600 via-brand-500 to-teal-glow" />
        <div className="px-8 pb-8">
          <img
            src={`https://github.com/${profile.githubUser}.png?size=240`}
            alt={profile.name}
            className="-mt-14 size-28 rounded-3xl border-4 border-white object-cover shadow-xl dark:border-[#0f1424]"
          />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{profile.name}</h1>
              <p className="mt-1 text-slate-500">{profile.role}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                <MapPin className="size-4" /> {profile.location}
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => void window.stackpilot.openExternal(profile.links[0]?.url ?? repoUrl)} icon={<GithubIcon className="size-4" />}>
                Follow
              </Button>
              <Button variant="primary" onClick={() => void window.stackpilot.openExternal(repoUrl)} icon={<Star className="size-4" />}>
                Star StackPilot
              </Button>
            </div>
          </div>
          <p className="mt-6 max-w-3xl leading-relaxed text-slate-600 dark:text-slate-300">{profile.bio}</p>
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {profile.links.map((l) => (
          <LinkCard key={l.id} link={l} />
        ))}
      </div>
      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">StackPilot is open source</h2>
          <p className="text-sm text-slate-500">MIT licensed. Issues, ideas and pull requests are welcome.</p>
        </div>
        <Button onClick={() => void window.stackpilot.openExternal(repoUrl)} icon={<GithubIcon className="size-4" />}>
          View on GitHub
        </Button>
      </Card>
    </div>
  )
}
