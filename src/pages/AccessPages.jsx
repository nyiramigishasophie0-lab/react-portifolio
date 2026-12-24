
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  Activity, ArrowLeft, ArrowUpRight, BookOpen, Check, ChevronRight,
  CircleAlert, FileText, FolderKanban, ImagePlus, LoaderCircle,
  LogOut, Mail, Moon, Plus, Save, Settings, ShieldCheck, Sun, Trash2, X,
} from 'lucide-react'
import { supabase, supabaseConfigured } from '../lib/supabase'

const emptyProject = {
  title: '',
  category: 'Web application',
  description: '',
  technologies: '',
  image: '',
}

const emptyBlog = {
  title: '',
  category: '',
  date: '',
  excerpt: '',
  image: '',
}

function PageLoading({ label = 'Loading secure workspace…' }) {
  return (
    <div className="access-loading">
      <LoaderCircle className="spin" size={24} />
      <span>{label}</span>
    </div>
  )
}

function AccessMessage({ title, children, action }) {
  return (
    <main className="access-page">
      <div className="access-card access-message">
        <Link className="access-brand" to="/">
          sophie<span>.</span>
        </Link>
        <span className="access-message-icon">
          <ShieldCheck size={23} />
        </span>
        <h1>{title}</h1>
        <p>{children}</p>
        {action}
        <Link className="access-back-link" to="/">
          <ArrowLeft size={15} /> Back to portfolio
        </Link>
      </div>
    </main>
  )
}

function ProtectedAdmin({ children }) {
  const [access, setAccess] = useState(
    supabaseConfigured ? 'checking' : 'unconfigured'
  )

  useEffect(() => {
    if (!supabaseConfigured) return

    let active = true

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return

        if (!session?.user) {
          setAccess('signed-out')
        } else {
          setAccess(
            session.user.app_metadata?.role === 'admin'
              ? 'admin'
              : 'forbidden'
          )
        }
      }
    )

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return

      if (error) {
        setAccess('error')
      } else if (!data.session) {
        setAccess('signed-out')
      } else {
        setAccess(
          data.session.user.app_metadata?.role === 'admin'
            ? 'admin'
            : 'forbidden'
        )
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  if (access === 'checking') return <PageLoading />

  if (access === 'signed-out') {
    return <Navigate to="/login" replace />
  }

  if (access === 'unconfigured') {
    return (
      <AccessMessage title="Admin access needs setup">
        Supabase is not configured. Check your environment variables.
      </AccessMessage>
    )
  }

  if (access === 'forbidden') {
    return (
      <AccessMessage
        title="Admin access required"
        action={
          <button
            className="button button-outline access-signout"
            onClick={() => supabase.auth.signOut()}
            type="button"
          >
            Sign out <LogOut size={15} />
          </button>
        }
      >
        This account does not have the admin permission in Supabase.
      </AccessMessage>
    )
  }

  if (access === 'error') {
    return (
      <AccessMessage title="Could not verify access">
        Supabase could not verify your account. Please refresh the page.
      </AccessMessage>
    )
  }

  return children
}

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (!supabaseConfigured) {
      setMessage('Supabase is not configured. Check your .env file.')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) throw error

      if (data.user.app_metadata?.role !== 'admin') {
        await supabase.auth.signOut()
        setMessage('This account does not have admin access.')
        return
      }

      navigate('/admin', { replace: true })
    } catch (error) {
      console.error('Admin sign-in failed:', error)
      setMessage('Sign-in failed. Check your email and password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="access-page">
      <div className="access-card">
        <Link className="access-brand" to="/">
          sophie<span>.</span>
        </Link>

        <div className="login-icon">
          <ShieldCheck size={22} />
        </div>

        <span className="eyebrow">Private workspace</span>
        <h1>Welcome back</h1>
        <p className="access-intro">
          Sign in with your authorized administrator account.
        </p>

        <form className="access-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          {message && (
            <p className="access-error" role="alert">
              <CircleAlert size={16} />
              {message}
            </p>
          )}

          <button
            className="button button-primary access-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in securely'}
            <ArrowUpRight size={16} />
          </button>
        </form>

        <Link className="access-back-link" to="/">
          <ArrowLeft size={15} /> Back to portfolio
        </Link>
      </div>
    </main>
  )
}

const tabLabels = [
  { id: 'overview', title: 'Overview', icon: FolderKanban },
  { id: 'projects', title: 'Projects', icon: FolderKanban },
  { id: 'blogs', title: 'Blog posts', icon: BookOpen },
  { id: 'messages', title: 'Messages', icon: Mail },
  { id: 'settings', title: 'Profile & settings', icon: Settings },
]

function AdminDashboard() {
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('overview')
  const [projectItems, setProjectItems] = useState([])
  const [blogItems, setBlogItems] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [adminEmail, setAdminEmail] = useState('')

  const [dashboardError, setDashboardError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingId, setEditingId] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('sophie-dashboard-theme') === 'dark'
  )

  const [form, setForm] = useState(emptyProject)

  const isBlog = activeTab === 'blogs'
  const collectionName = isBlog ? 'blogs' : 'projects'
  const entries = isBlog ? blogItems : projectItems

  const refreshData = useCallback(async () => {
    const [projectsResult, blogsResult, messagesResult] =
      await Promise.all([
        supabase.from('projects').select('*')
          .order('created_at', { ascending: true }),

        supabase.from('blogs').select('*')
          .order('created_at', { ascending: true }),

        supabase.from('contact_messages').select('*')
          .order('created_at', { ascending: false }),
      ])

    const failed = [
      projectsResult,
      blogsResult,
      messagesResult,
    ].find((result) => result.error)

    if (failed) throw failed.error

    setProjectItems(projectsResult.data || [])
    setBlogItems(blogsResult.data || [])
    setMessages(messagesResult.data || [])
  }, [])

  useEffect(() => {
    let active = true

    async function load() {
      try {
        await refreshData()
      } catch (error) {
        console.error('Dashboard loading error:', error)

        if (active) {
          setDashboardError(
            'Could not load dashboard data. Check Supabase and RLS policies.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [refreshData])

  useEffect(() => {
    localStorage.setItem(
      'sophie-dashboard-theme',
      darkMode ? 'dark' : 'light'
    )
  }, [darkMode])

  useEffect(() => {
    let active = true
    supabase.auth.getUser().then(({ data, error }) => {
      if (active && !error) setAdminEmail(data.user?.email || '')
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    return () => {
      if (preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview)
      }
    }
  }, [preview])

  function resetEditor() {
    setEditingId('')
    setSelectedFile(null)
    setPreview('')
    setForm(isBlog ? { ...emptyBlog } : { ...emptyProject })
  }

  function startCreate() {
    resetEditor()
    setNotice('')
    setDashboardError('')
  }

  function startEdit(item) {
    setEditingId(item.id)
    setNotice('')
    setDashboardError('')
    setSelectedFile(null)
    setPreview(item.image || '')

    setForm(
      isBlog
        ? {
          title: item.title || '',
          category: item.category || '',
          date: item.date || '',
          excerpt: item.excerpt || '',
          image: item.image || '',
        }
        : {
          title: item.title || '',
          category: item.category || 'Web application',
          description: item.description || '',
          technologies: Array.isArray(item.technologies)
            ? item.technologies.join(', ')
            : item.technologies || '',
          image: item.image || '',
        }
    )
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setDashboardError('Please select an image file.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setDashboardError('Image must be 5 MB or smaller.')
      event.target.value = ''
      return
    }

    if (preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview)
    }

    setSelectedFile(file)
    setPreview(URL.createObjectURL(file))
    setDashboardError('')
  }

  async function uploadImage() {
    if (!selectedFile) return form.image

    setUploading(true)

    try {
      const safeName = selectedFile.name
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, '-')

      const filePath =
        `${collectionName}/${Date.now()}-${crypto.randomUUID()}-${safeName}`

      const { error } = await supabase.storage
        .from('portfolio-images')
        .upload(filePath, selectedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: selectedFile.type,
        })

      if (error) throw error

      const { data } = supabase.storage
        .from('portfolio-images')
        .getPublicUrl(filePath)

      return data.publicUrl
    } finally {
      setUploading(false)
    }
  }

  async function handleSave(event) {
    event.preventDefault()

    setSaving(true)
    setDashboardError('')
    setNotice('')

    try {
      if (!form.image && !selectedFile) {
        throw new Error('Please select an image.')
      }

      const imageUrl = await uploadImage()

      const payload = isBlog
        ? {
          title: form.title.trim(),
          category: form.category.trim(),
          date: form.date.trim(),
          excerpt: form.excerpt.trim(),
          image: imageUrl,
          updated_at: new Date().toISOString(),
        }
        : {
          title: form.title.trim(),
          category: form.category.trim(),
          description: form.description.trim(),
          technologies: form.technologies
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
          image: imageUrl,
          updated_at: new Date().toISOString(),
        }

      if (editingId) {
        const { error } = await supabase
          .from(collectionName)
          .update(payload)
          .eq('id', editingId)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from(collectionName)
          .insert({
            ...payload,
            id: `${Date.now()}-${crypto.randomUUID()}`,
          })

        if (error) throw error
      }

      await refreshData()

      resetEditor()
      setNotice(isBlog ? 'Blog post saved successfully.' : 'Project saved successfully.')
    } catch (error) {
      console.error('Save error:', error)
      setDashboardError(
        error.message || 'Could not save your content. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    const kind = isBlog ? 'blog post' : 'project'

    if (!window.confirm(`Delete "${item.title}"?`)) return

    setDashboardError('')
    setNotice('')

    try {
      const { error } = await supabase
        .from(collectionName)
        .delete()
        .eq('id', item.id)

      if (error) throw error

      await refreshData()

      if (editingId === item.id) resetEditor()

      setNotice(`${kind} deleted successfully.`)
    } catch (error) {
      console.error('Delete error:', error)
      setDashboardError(`Could not delete this ${kind}.`)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)

    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Sign-out error:', error)
      setDashboardError('Sign out failed. Please try again.')
      setSigningOut(false)
    }
  }

  function switchTab(tab) {
    setActiveTab(tab)
    setDashboardError('')
    setNotice('')
    setEditingId('')
    setSelectedFile(null)
    setPreview('')
    setForm(tab === 'blogs' ? { ...emptyBlog } : { ...emptyProject })
  }

  const recentActivities = [
    ...projectItems.map((item) => ({
      id: `project-${item.id}`,
      label: item.title,
      kind: 'Project updated',
      date: item.updated_at || item.created_at,
      icon: FolderKanban,
    })),
    ...blogItems.map((item) => ({
      id: `blog-${item.id}`,
      label: item.title,
      kind: 'Blog post updated',
      date: item.updated_at || item.created_at,
      icon: BookOpen,
    })),
    ...messages.map((item) => ({
      id: `message-${item.id}`,
      label: item.subject || `Message from ${item.name}`,
      kind: `New message from ${item.name}`,
      date: item.created_at,
      icon: Mail,
    })),
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 5)

  if (loading) {
    return (
      <main className="admin-page">
        <PageLoading label="Preparing your dashboard…" />
      </main>
    )
  }

  return (
    <main className={`admin-page ${darkMode ? 'admin-dark' : 'admin-light'}`}>
      <header className="admin-topbar">
        <Link className="brand" to="/">
          sophie<span>.</span>
          <small>studio</small>
        </Link>

        <div className="admin-account">
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setDarkMode((value) => !value)}
            aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
            aria-pressed={darkMode}
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            {darkMode ? 'Light mode' : 'Dark mode'}
          </button>

          <div className="admin-profile-chip">
            <span className="admin-avatar" aria-hidden="true">{(adminEmail || 'S').slice(0, 1).toUpperCase()}</span>
            <span className="admin-profile-copy"><strong>{adminEmail || 'Sophie'}</strong><small>Administrator</small></span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={15} />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </header>

      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-welcome">
            <span className="eyebrow">Portfolio manager</span>
            <h1>Your dashboard</h1>
            <p>Manage your work and keep your portfolio up to date.</p>
          </div>

          <nav className="admin-menu" aria-label="Dashboard navigation">
            {tabLabels.map(({ id, title, icon: Icon }) => (
              <button
                className={activeTab === id ? 'admin-menu-item active' : 'admin-menu-item'}
                type="button"
                key={id}
                onClick={() => switchTab(id)}
              >
                <Icon size={17} />
                {title}
                <ChevronRight size={15} />
              </button>
            ))}
          </nav>

          <Link className="admin-back-link" to="/">
            <ArrowLeft size={15} /> View portfolio
          </Link>
        </aside>

        <section className="admin-content">
          {dashboardError && (
            <p className="dashboard-notice error" role="alert">
              <CircleAlert size={16} /> {dashboardError}
            </p>
          )}

          {notice && (
            <p className="dashboard-notice success" role="status">
              <Check size={16} /> {notice}
            </p>
          )}

          {activeTab === 'overview' ? (
            <div className="dashboard-overview">
              <span className="eyebrow">At a glance</span>
              <h2>Welcome back, Sophie</h2>
              <p className="admin-intro">
                Your portfolio content is ready to review and update.
              </p>

              <div className="dashboard-stats">
                <button className="dashboard-stat" onClick={() => switchTab('projects')} type="button">
                  <span className="stat-icon purple"><FolderKanban size={20} /></span>
                  <span className="stat-label">Total projects</span>
                  <strong>{projectItems.length}</strong>
                  <span className="stat-action">Manage projects <ArrowUpRight size={14} /></span>
                </button>

                <button className="dashboard-stat" onClick={() => switchTab('blogs')} type="button">
                  <span className="stat-icon yellow"><FileText size={20} /></span>
                  <span className="stat-label">Total blogs</span>
                  <strong>{blogItems.length}</strong>
                  <span className="stat-action">Manage posts <ArrowUpRight size={14} /></span>
                </button>

                <button className="dashboard-stat" onClick={() => switchTab('messages')} type="button">
                  <span className="stat-icon green"><Mail size={20} /></span>
                  <span className="stat-label">Contact messages</span>
                  <strong>{messages.length}</strong>
                  <span className="stat-action">View inbox <ArrowUpRight size={14} /></span>
                </button>
              </div>

              <div className="dashboard-tip">
                <span className="tip-icon"><Check size={17} /></span>
                <div>
                  <strong>You’re in control</strong>
                  <p>Only authorized admin accounts can change portfolio content.</p>
                </div>
              </div>

              <section className="activity-panel" aria-labelledby="recent-activity-title">
                <div className="activity-panel-heading">
                  <div><span className="eyebrow">Workspace</span><h3 id="recent-activity-title">Recent activity</h3></div>
                  <Activity size={19} aria-hidden="true" />
                </div>
                {recentActivities.length ? (
                  <ul className="activity-list">
                    {recentActivities.map(({ id, label, kind, date, icon: Icon }) => (
                      <li key={id}>
                        <span className="activity-icon"><Icon size={16} /></span>
                        <div className="activity-copy"><strong>{label}</strong><span>{kind}</span></div>
                        <time dateTime={date || undefined}>{date ? new Date(date).toLocaleDateString() : 'Recently'}</time>
                      </li>
                    ))}
                  </ul>
                ) : <p className="activity-empty">Updates and new messages will appear here.</p>}
              </section>
            </div>
          ) : activeTab === 'settings' ? (
            <div className="manage-section profile-settings">
              <div className="manage-heading">
                <div><span className="eyebrow">Workspace preferences</span><h2>Profile & settings</h2><p>Review your administrator account and dashboard appearance.</p></div>
              </div>
              <section className="profile-card">
                <span className="profile-card-avatar">{(adminEmail || 'S').slice(0, 1).toUpperCase()}</span>
                <div className="profile-card-copy"><span className="settings-label">Signed in as</span><h3>{adminEmail || 'Sophie'}</h3><p>Administrator account · Supabase Auth</p></div>
                <ShieldCheck className="profile-verified-icon" size={22} aria-label="Admin account protected" />
              </section>
              <section className="settings-card">
                <div><span className="settings-label">Appearance</span><h3>Dashboard theme</h3><p>Your preference is saved in this browser and restored next time.</p></div>
                <div className="theme-options" role="group" aria-label="Dashboard theme">
                  <button type="button" className={!darkMode ? 'theme-option selected' : 'theme-option'} aria-pressed={!darkMode} onClick={() => setDarkMode(false)}><Sun size={17} /> Light</button>
                  <button type="button" className={darkMode ? 'theme-option selected' : 'theme-option'} aria-pressed={darkMode} onClick={() => setDarkMode(true)}><Moon size={17} /> Dark</button>
                </div>
              </section>
            </div>
          ) : activeTab === 'messages' ? (
            <div className="manage-section">
              <div className="manage-heading">
                <div>
                  <span className="eyebrow">Inbox</span>
                  <h2>Contact messages</h2>
                  <p>Messages sent through your portfolio contact form.</p>
                </div>
              </div>

              {messages.length ? (
                <div className="messages-table-wrap">
                  <table className="messages-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Subject</th>
                        <th>Message</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((message) => (
                        <tr key={message.id}>
                          <td>{message.name || '—'}</td>
                          <td>{message.email || '—'}</td>
                          <td>{message.phone || '—'}</td>
                          <td>{message.subject || '—'}</td>
                          <td className="message-content">{message.message || '—'}</td>
                          <td>
                            {message.created_at
                              ? new Date(message.created_at).toLocaleDateString()
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <Mail size={25} />
                  <h3>Your inbox is clear</h3>
                  <p>New contact form submissions will appear here.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="manage-section">
              <div className="manage-heading">
                <div>
                  <span className="eyebrow">{isBlog ? 'Editorial' : 'Your work'}</span>
                  <h2>{isBlog ? 'Manage blog posts' : 'Manage projects'}</h2>
                  <p>
                    {isBlog
                      ? 'Add stories and keep your writing current.'
                      : 'Showcase the work you’re proud of.'}
                  </p>
                </div>

                <button className="button button-primary" type="button" onClick={startCreate}>
                  <Plus size={16} /> New {isBlog ? 'post' : 'project'}
                </button>
              </div>

              <div className="content-manager">
                <div className="entry-list">
                  {entries.map((item) => (
                    <article
                      className={`entry-row ${editingId === item.id ? 'selected' : ''}`}
                      key={item.id}
                    >
                      <div>
                        <span>{item.category || (isBlog ? 'Story' : 'Project')}</span>
                        <h3>{item.title}</h3>
                      </div>

                      <div className="entry-actions">
                        <button type="button" onClick={() => startEdit(item)}>Edit</button>
                        <button
                          type="button"
                          className="delete-action"
                          onClick={() => handleDelete(item)}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </article>
                  ))}

                  {!entries.length && (
                    <div className="empty-state">
                      <FileText size={24} />
                      <h3>No content yet</h3>
                      <p>Create your first {isBlog ? 'blog post' : 'project'}.</p>
                    </div>
                  )}
                </div>

                <form className="content-editor" onSubmit={handleSave}>
                  <div className="editor-heading">
                    <h3>{editingId ? 'Edit entry' : `New ${isBlog ? 'post' : 'project'}`}</h3>
                    {editingId && (
                      <button type="button" onClick={startCreate} aria-label="Cancel editing">
                        <X size={17} />
                      </button>
                    )}
                  </div>

                  <label>
                    Title
                    <input
                      value={form.title}
                      onChange={(event) => setForm({ ...form, title: event.target.value })}
                      maxLength={140}
                      required
                    />
                  </label>

                  <div className="editor-two">
                    <label>
                      Category
                      <input
                        value={form.category}
                        onChange={(event) => setForm({ ...form, category: event.target.value })}
                        maxLength={60}
                        required
                      />
                    </label>

                    {isBlog && (
                      <label>
                        Short date
                        <input
                          value={form.date}
                          onChange={(event) => setForm({ ...form, date: event.target.value })}
                          maxLength={60}
                          placeholder="e.g. Learning by doing"
                        />
                      </label>
                    )}
                  </div>

                  <label>
                    Description
                    <textarea
                      value={isBlog ? form.excerpt : form.description}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          [isBlog ? 'excerpt' : 'description']: event.target.value,
                        })
                      }
                      rows={4}
                      maxLength={500}
                      required
                    />
                  </label>

                  {!isBlog && (
                    <label>
                      Technologies <span className="field-hint">(comma separated)</span>
                      <input
                        value={form.technologies}
                        onChange={(event) => setForm({ ...form, technologies: event.target.value })}
                        placeholder="React, JavaScript, CSS"
                      />
                    </label>
                  )}

                  <label>
                    Upload image
                    <span className="image-upload-box">
                      <ImagePlus size={23} />
                      <span>{selectedFile ? selectedFile.name : 'Choose an image from your computer'}</span>
                      <small>PNG, JPG or WEBP · Maximum 5 MB</small>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                      />
                    </span>
                  </label>

                  {preview && (
                    <div className="image-preview">
                      <img src={preview} alt="Selected preview" />
                    </div>
                  )}

                  <button
                    className="button button-primary save-entry"
                    type="submit"
                    disabled={saving || uploading}
                  >
                    {saving || uploading
                      ? 'Saving…'
                      : editingId
                        ? 'Save changes'
                        : 'Add to portfolio'}
                    <Save size={15} />
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>

      <footer className="admin-footer">
        <span>Secure portfolio workspace</span>
        <Link to="/">Back to portfolio <ArrowUpRight size={13} /></Link>
      </footer>
    </main>
  )
}

export { AdminDashboard, LoginPage, ProtectedAdmin }
