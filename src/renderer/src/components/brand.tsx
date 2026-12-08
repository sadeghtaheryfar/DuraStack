import { siGithub, siInstagram, siTelegram, siX } from 'simple-icons'

type Props = { className?: string }

const make =
  (path: string, title: string) =>
  ({ className }: Props): React.JSX.Element => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} role="img" aria-label={title}>
      <path d={path} />
    </svg>
  )

export const GithubIcon = make(siGithub.path, 'GitHub')
export const InstagramIcon = make(siInstagram.path, 'Instagram')
export const TelegramIcon = make(siTelegram.path, 'Telegram')
export const XIcon = make(siX.path, 'X')
