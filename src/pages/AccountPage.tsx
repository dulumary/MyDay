import { useRef, useState, type FormEvent } from 'react'
import { SiteHeader } from '../components/SiteHeader'
import { supabase } from '../supabase'
import './TaskRegistrationPage.css'
import './AccountPage.css'

type SignupField = 'email' | 'password' | 'password-confirmation' | 'nickname'
type FieldErrors = Partial<Record<SignupField, string>>

function AccountField({ name, label, type, autoComplete, error, readOnly }: {
  name: SignupField
  label: string
  type: 'email' | 'password' | 'text'
  autoComplete: string
  error?: string
  readOnly: boolean
}) {
  const id = `account-${name}`

  return (
    <div className="task-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <p id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}

type AccountPageProps = { mode: 'login' } | {
  mode: 'signup'
  onFinishingSignupChange: (finishing: boolean) => void
}

export function AccountPage(props: AccountPageProps) {
  const { mode } = props
  const isSignup = mode === 'signup'
  const title = isSignup ? '회원가입' : '로그인'
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'signout-error' | 'success'>('idle')
  const submitting = useRef(false)
  const accountCreated = useRef(false)

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return

    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    const errors: FieldErrors = {}
    if (!email) errors.email = '이메일을 입력해 주세요.'
    if (!password) errors.password = '비밀번호를 입력해 주세요.'
    setFieldErrors(errors)
    setFormError('')

    if (!email || !password) {
      document.getElementById(email ? 'account-password' : 'account-email')?.focus()
      return
    }
    if (!supabase) {
      setFormError('로그인 서비스 연결 설정을 확인해 주세요.')
      return
    }

    submitting.current = true
    setStatus('submitting')

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (!error && data.session) return

      if (error?.code === 'invalid_credentials' || error?.code === 'validation_failed') {
        setFormError('이메일 또는 비밀번호를 확인해 주세요.')
      } else if (error?.code === 'email_not_confirmed') {
        setFormError('이메일 확인을 완료한 후 로그인해 주세요.')
      } else if (error?.status === 429) {
        setFormError('로그인 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.')
      } else {
        setFormError('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.')
      }
    } catch {
      setFormError('로그인 서비스에 연결하지 못했습니다. 연결 상태를 확인해 주세요.')
    }

    submitting.current = false
    setStatus('idle')
  }

  async function submitSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (props.mode !== 'signup' || submitting.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    const confirmation = String(fields.get('password-confirmation') ?? '')
    const nickname = String(fields.get('nickname') ?? '').trim()
    setFormError('')

    if (!accountCreated.current) {
      const errors: FieldErrors = {}
      if (!email) errors.email = '이메일을 입력해 주세요.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = '올바른 이메일 주소를 입력해 주세요.'
      if (!password.trim()) errors.password = '비밀번호를 입력해 주세요.'
      else if ([...password].length < 6) errors.password = '비밀번호를 6자 이상 입력해 주세요.'
      if (!confirmation.trim()) errors['password-confirmation'] = '비밀번호 확인을 입력해 주세요.'
      else if (password !== confirmation) errors['password-confirmation'] = '비밀번호가 일치하지 않습니다.'
      if (!nickname) errors.nickname = '닉네임을 입력해 주세요.'
      setFieldErrors(errors)

      const firstField = Object.keys(errors)[0]
      if (firstField) {
        document.getElementById(`account-${firstField}`)?.focus()
        return
      }
    }

    if (!supabase) {
      setFormError('회원가입 서비스 연결 설정을 확인해 주세요.')
      return
    }

    submitting.current = true
    setStatus('submitting')

    try {
      if (!accountCreated.current) {
        props.onFinishingSignupChange(true)
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: nickname } },
        })

        if (error?.code === 'user_already_exists' || error?.code === 'email_exists' ||
          error?.message === 'User already registered' || data.user?.identities?.length === 0) {
          setFieldErrors({ email: '이미 가입된 이메일입니다.' })
          return
        }
        if (error?.code === 'weak_password') {
          setFieldErrors({ password: '프로젝트의 비밀번호 보안 기준을 충족하는 비밀번호를 입력해 주세요.' })
          return
        }
        if (error?.code === 'email_address_invalid' || error?.code === 'email_address_not_authorized') {
          setFieldErrors({ email: '이 이메일 주소로는 가입할 수 없습니다.' })
          return
        }
        if (error?.status === 429) {
          setFormError('가입 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.')
          return
        }
        if (error?.code === 'signup_disabled' || error?.code === 'email_provider_disabled') {
          setFormError('현재 이메일 회원가입이 비활성화되어 있습니다.')
          return
        }
        if (error || !data.user) throw error ?? new Error('Missing signup user')
        if (!data.session) {
          setFormError('이메일 확인이 필요한 계정이 생성되었습니다. Supabase의 Confirm email 설정을 확인해 주세요.')
          return
        }

        accountCreated.current = true
        form.reset()
      }

      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error

      setStatus('success')
      window.setTimeout(() => window.location.replace('/login'), 1200)
    } catch {
      if (accountCreated.current) {
        submitting.current = false
        setStatus('signout-error')
      }
      setFormError(accountCreated.current
        ? '계정이 생성되었습니다. 로그인 화면으로 이동하려면 세션 종료를 다시 시도해 주세요.'
        : '회원가입을 완료하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.')
    } finally {
      if (!accountCreated.current) {
        props.onFinishingSignupChange(false)
        submitting.current = false
        setStatus('idle')
      }
    }
  }

  const busy = status === 'submitting' || status === 'success'
  const readOnly = busy || status === 'signout-error'

  return (
    <>
      <SiteHeader />
      <main className="shell dashboard account-page">
        <div className="page-heading task-page-heading">
          <h1 id="account-page-title">{title}</h1>
        </div>

        <form
          className="card task-registration-form"
          aria-labelledby="account-page-title"
          noValidate
          onSubmit={isSignup ? submitSignup : submitLogin}
        >
          <AccountField name="email" label="이메일" type="email" autoComplete="email" error={fieldErrors.email} readOnly={readOnly} />
          <AccountField name="password" label="비밀번호" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} error={fieldErrors.password} readOnly={readOnly} />
          {isSignup && (
            <>
              <AccountField name="password-confirmation" label="비밀번호 확인" type="password" autoComplete="new-password" error={fieldErrors['password-confirmation']} readOnly={readOnly} />
              <AccountField name="nickname" label="닉네임" type="text" autoComplete="nickname" error={fieldErrors.nickname} readOnly={readOnly} />
            </>
          )}
          <div className="account-actions">
            {formError && <p className="account-error" role="alert">{formError}</p>}
            {status === 'success' && <p role="status">회원가입이 완료되었습니다. 로그인 화면으로 이동합니다.</p>}
            <button className="task-action" type="submit" disabled={busy}>
              {status === 'submitting' ? '처리 중…' : status === 'signout-error' ? '세션 종료 다시 시도' : title}
            </button>
            <a className="account-switch-link" href={isSignup ? '/login' : '/signup'}>
              {isSignup ? '로그인' : '회원가입'}
            </a>
          </div>
        </form>
      </main>
    </>
  )
}
