import { conta, useConta } from './conta.js'

/*
  Botão "Entrar / Minha conta" — o mesmo login do Mockup 2D.
  Só aparece quando as contas estão ligadas no admin (etapa 1 ou 2).
*/

const MOCKUP_2D_URL = 'https://genesisgns91.github.io/Mockup-2D/'
const LOJA_URL = 'https://genesisgns91.github.io/Almatie/'

function UserIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

export default function ContaButton({ variant = 'desktop' }) {
  const estado = useConta()

  if (!estado || !estado.ligado) return null

  const logado = Boolean(estado.usuario)
  const rotulo = logado ? estado.plano.nome : 'Entrar'
  const titulo = logado ? `${estado.usuario.email} · plano ${estado.plano.nome}` : 'Entrar ou criar conta (vale para os mockups 2D e 3D)'

  return (
    <button
      type="button"
      className={`conta-btn conta-btn-${variant}${logado ? ' logado' : ''}`}
      onClick={() => conta()?.abrir()}
      title={titulo}
      aria-label={titulo}
    >
      <UserIcon size={variant === 'mobile' ? 19 : 17} />
      {variant !== 'mobile' && <span>{rotulo}</span>}
    </button>
  )
}

/* link para a loja de artes Almatiê Art */
export function LinkLoja() {
  return (
    <a
      className="link-2d link-loja"
      href={LOJA_URL}
      target="_blank"
      rel="noopener"
      title="Almatiê Art: loja de artes digitais para personalizar"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </svg>
      <span>Loja de artes</span>
    </a>
  )
}

/* link para o Mockup 2D (as duas ferramentas são um aplicativo só) */
export function Link2D({ variant = 'desktop' }) {
  return (
    <a
      className={`link-2d link-2d-${variant}`}
      href={MOCKUP_2D_URL}
      title="Mockups 2D: camisetas, ecobags e canecas em fotos"
    >
      {variant === 'mobile' ? '2D' : 'Mockups 2D'}
    </a>
  )
}
