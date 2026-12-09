import { Icon } from './Icon'

import { useContext, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { AuthUserContext } from '../authSession'
import { supabase } from '../supabase'

const menu = [
  { id: 'home', label: '홈', href: '/' },
  { id: 'tasks', label: '할 일', href: '/tasks' },
  { id: 'diary', label: '일기', href: '/diary' },
  { id: 'calendar', label: '캘린더', href: '/calendar' },
] as const

export function SiteHeader({ currentPage }: { currentPage?: (typeof menu)[number]['id'] }) {
  const user = useContext(AuthUserContext)

  return (
    <header className="site-header">
      <div className="shell header-content">
        <div className="brand"><span className="brand-mark"><Icon name="sprout" /></span>나의 하루</div>
        <nav aria-label="상단 메뉴">
          <ul className="menu">
            {menu.map((item) => (
              <li key={item.id}>
                <a className="menu-item" href={item.href} aria-current={currentPage === item.id ? 'page' : undefined}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {user
          ? <UserMenu key={user.id} user={user} />
          : <a className="menu-item header-user" href="/login">로그인</a>}
      </div>
    </header>
  )
}

function UserMenu({ user }: { user: User }) {
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const pending = useRef(false)
  const displayName = user.user_metadata.display_name
  const nickname = typeof displayName === 'string' ? displayName.trim() : ''

  async function signOut() {
    if (!supabase || pending.current) return

    pending.current = true
    setSigningOut(true)
    setSignOutError('')

    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch {
      setSignOutError('로그아웃하지 못했습니다. 다시 시도해 주세요.')
      pending.current = false
      setSigningOut(false)
    }
  }

  return (
    <details className="header-user">
      <summary className="menu-item header-user-toggle">{nickname || user.email || '내 계정'}</summary>
      <div className="card header-user-panel">
        <strong>{nickname || '닉네임 없음'}</strong>
        <p className="muted">{user.email}</p>
        <button className="task-action" type="button" onClick={signOut} disabled={signingOut}>
          {signingOut ? '로그아웃 중…' : '로그아웃'}
        </button>
        {signOutError && <p className="header-user-error" role="alert">{signOutError}</p>}
      </div>
    </details>
  )
}
