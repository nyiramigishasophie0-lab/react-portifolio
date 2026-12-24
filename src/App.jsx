
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import {
  ArrowDown, ArrowRight, ArrowUpRight, BriefcaseBusiness, CheckCircle2,
  Code2, Download, GraduationCap, Layers3, LoaderCircle, Mail, MapPin,
  Menu, Palette, Phone, Send, Sparkles, UserRound, X,
} from 'lucide-react'
import {
  supabase,
  supabaseConfigured,
  testSupabaseConnection,
} from './lib/supabase'
import { skills, services, education } from './data/portfolio'
import ChatWidget from './components/ChatWidget'
import './App.css'

const accessScreens = () => import('./pages/AccessPages')

const LoginPage = lazy(() =>
  accessScreens().then((module) => ({ default: module.LoginPage })),
)

const AdminDashboard = lazy(() =>
  accessScreens().then((module) => ({ default: module.AdminDashboard })),
)

const ProtectedAdmin = lazy(() =>
  accessScreens().then((module) => ({ default: module.ProtectedAdmin })),
)

const navigation = [
  ['Home', 'home'],
  ['About', 'about'],
  ['Services', 'services'],
  ['Skills', 'skills'],
  ['Education', 'education'],
  ['Projects', 'projects'],
  ['Blog', 'blog'],
  ['Contact', 'contact'],
]

const typingRoles = ['Frontend Developer', 'UI/UX Designer']

function Navigation() {
  const [active, setActive] = useState('home')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const sections = navigation
      .map(([, id]) => document.getElementById(id))
      .filter(Boolean)

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (visible) setActive(visible.target.id)
      },
      {
        rootMargin: '-22% 0px -65% 0px',
        threshold: [0, 0.1, 0.4],
      },
    )

    sections.forEach((section) => observer.observe(section))

    return () => observer.disconnect()
  }, [])

  return (
    <header className="site-header">
      <div className="nav-shell">
        <a className="brand" href="#home" aria-label="Sophie, home">
          sophie<span>.</span>
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>

        <nav
          className={`main-nav ${open ? 'is-open' : ''}`}
          aria-label="Main navigation"
        >
          {navigation.map(([label, id]) => (
            <a
              className={active === id ? 'nav-link active' : 'nav-link'}
              href={`#${id}`}
              key={id}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}

          <Link
            className="nav-login"
            to="/login"
            onClick={() => setOpen(false)}
          >
            Login <ArrowUpRight size={14} />
          </Link>
        </nav>
      </div>
    </header>
  )
}

function TypingRole() {
  const [roleIndex, setRoleIndex] = useState(0)
  const [length, setLength] = useState(0)
  const [deleting, setDeleting] = useState(false)

  const role = typingRoles[roleIndex]

  useEffect(() => {
    let timer

    if (!deleting && length < role.length) {
      timer = window.setTimeout(
        () => setLength((value) => value + 1),
        75,
      )
    } else if (!deleting) {
      timer = window.setTimeout(() => setDeleting(true), 1300)
    } else if (length > 0) {
      timer = window.setTimeout(
        () => setLength((value) => value - 1),
        38,
      )
    } else {
      timer = window.setTimeout(() => {
        setDeleting(false)
        setRoleIndex((value) => (value + 1) % typingRoles.length)
      }, 80)
    }

    return () => window.clearTimeout(timer)
  }, [deleting, length, role.length])

  return (
    <span className="typed-role" aria-label={role}>
      {role.slice(0, length)}
      <span className="typing-cursor" aria-hidden="true">|</span>
    </span>
  )
}

function SectionHeading({ eyebrow, title, highlight }) {
  return (
    <div className="section-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>
        {title} <span>{highlight}</span>
      </h2>
    </div>
  )
}

/* =========================================
   SUPABASE PORTFOLIO CONTENT
========================================= */

function usePortfolioContent() {
  const [liveProjects, setLiveProjects] = useState([])
  const [liveBlogs, setLiveBlogs] = useState([])
  const [contentLoading, setContentLoading] = useState(
    () => Boolean(supabaseConfigured && supabase),
  )
  const [contentError, setContentError] = useState(
    () => !supabaseConfigured || !supabase
      ? 'Portfolio content is not connected to Supabase.'
      : '',
  )

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      return undefined
    }

    let active = true

    async function loadContent() {
      try {
        const [projectResult, blogResult] = await Promise.all([
          supabase
            .from('projects')
            .select('*')
            .order('created_at', { ascending: false }),

          supabase
            .from('blogs')
            .select('*')
            .order('created_at', { ascending: false }),
        ])

        if (projectResult.error) throw projectResult.error
        if (blogResult.error) throw blogResult.error

        if (!active) return

        // Use the actual Supabase data, including empty arrays.
        // Deleted records will therefore not return from old defaults.
        setLiveProjects(projectResult.data || [])
        setLiveBlogs(blogResult.data || [])
        setContentError('')
      } catch (error) {
        console.error('Unable to load portfolio content:', error)

        if (active) {
          setContentError(
            'Unable to load the latest portfolio content. Please try again.',
          )
        }
      } finally {
        if (active) {
          setContentLoading(false)
        }
      }
    }

    loadContent()

    // Refresh content when the visitor returns to the browser tab.
    function handleWindowFocus() {
      loadContent()
    }

    window.addEventListener('focus', handleWindowFocus)

    // Listen for database changes.
    // Realtime must be enabled for these tables in Supabase.
    const channel = supabase
      .channel('public-portfolio-content')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'projects',
        },
        () => loadContent(),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blogs',
        },
        () => loadContent(),
      )
      .subscribe()

    return () => {
      active = false
      window.removeEventListener('focus', handleWindowFocus)
      supabase.removeChannel(channel)
    }
  }, [])

  return {
    liveProjects,
    liveBlogs,
    contentLoading,
    contentError,
  }
}

/* =========================================
   PROJECT CARD
========================================= */

function ProjectCard({ project }) {
  const technologies = Array.isArray(project.technologies)
    ? project.technologies
    : typeof project.technologies === 'string'
      ? project.technologies.split(',').map((item) => item.trim()).filter(Boolean)
      : []

  return (
    <article className="project-card">
      <div className="project-visual">
        {project.image ? (
          <img
            src={project.image}
            alt={`Project preview for ${project.title}`}
            loading="lazy"
          />
        ) : (
          <div className="project-image-placeholder">
            <Code2 size={35} />
          </div>
        )}

        <span className="project-category">
          {project.category || 'Selected work'}
        </span>
      </div>

      <div className="project-card-body">
        <div className="card-title-row">
          <h3>{project.title}</h3>
          <span className="project-sparkle">
            <Sparkles size={16} />
          </span>
        </div>

        <p>{project.description}</p>

        {technologies.length > 0 && (
          <div className="tag-list">
            {technologies.map((technology, index) => (
              <span key={`${technology}-${index}`}>{technology}</span>
            ))}
          </div>
        )}

        {project.github && (
          <div className="project-links">
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
            >
              <Code2 size={15} />
              Repository
              <ArrowUpRight size={13} />
            </a>

            {project.live && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
              >
                Live preview <ArrowUpRight size={13} />
              </a>
            )}
          </div>
        )}

        {!project.github && project.live && (
          <div className="project-links">
            <a
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
            >
              Live preview <ArrowUpRight size={13} />
            </a>
          </div>
        )}
      </div>
    </article>
  )
}

/* =========================================
   BLOG CARD
========================================= */

function BlogCard({ blog }) {
  return (
    <article className="blog-card">
      <div className="blog-image">
        {blog.image ? (
          <img
            src={blog.image}
            alt={`Illustration for ${blog.title}`}
            loading="lazy"
          />
        ) : (
          <div className="blog-image-placeholder">
            <Mail size={30} />
          </div>
        )}

        <span>{blog.category || 'Personal blog'}</span>
      </div>

      <div className="blog-card-body">
        <span className="blog-date">
          {blog.date || 'Notes from Sophie'}
        </span>

        <h3>{blog.title}</h3>

        <p>{blog.excerpt || blog.description || ''}</p>

        <a href="#contact" className="text-link">
          Let’s talk about it <ArrowRight size={15} />
        </a>
      </div>
    </article>
  )
}

/* =========================================
   CONTACT FORM
========================================= */

function ContactForm() {
  const [status, setStatus] = useState({
    type: '',
    message: '',
  })

  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    setSending(true)
    setStatus({ type: '', message: '' })

    try {
      if (!supabaseConfigured || !supabase) {
        throw new Error(
          'The contact form is not connected yet. Please configure Supabase to receive messages.',
        )
      }

      const { error } = await supabase
        .from('contact_messages')
        .insert({
          name: String(formData.get('name')).trim(),
          email: String(formData.get('email')).trim(),
          phone: String(formData.get('phone') || '').trim(),
          subject: String(formData.get('subject')).trim(),
          message: String(formData.get('message')).trim(),
        })

      if (error) throw error

      form.reset()

      setStatus({
        type: 'success',
        message: 'Thanks for reaching out. Your message has been sent.',
      })
    } catch (error) {
      console.error('Unable to send contact message.', error)

      setStatus({
        type: 'error',
        message:
          error.message ||
          'Your message could not be sent. Please try again later.',
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <form
      className="contact-form"
      id="contact-form"
      onSubmit={handleSubmit}
    >
      <div className="form-grid">
        <label>
          Name
          <input
            name="name"
            autoComplete="name"
            placeholder="Your name"
            maxLength="100"
            required
          />
        </label>

        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength="254"
            required
          />
        </label>
      </div>

      <label className="phone-field">
        <span>
          <Phone size={13} /> Phone Number
        </span>

        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="079 365 2063"
          pattern="\+?[0-9][0-9 .\(\)\-]{5,22}[0-9]"
          title="Enter a phone number using digits and common formatting."
          maxLength="25"
        />
      </label>

      <label>
        Subject
        <input
          name="subject"
          placeholder="What would you like to discuss?"
          maxLength="150"
          required
        />
      </label>

      <label>
        Message
        <textarea
          name="message"
          rows="5"
          placeholder="Tell me a little about your project…"
          maxLength="4000"
          required
        />
      </label>

      {status.message && (
        <p
          className={`form-status ${status.type}`}
          role="status"
        >
          {status.type === 'success' && <CheckCircle2 size={17} />}
          {status.message}
        </p>
      )}

      <button
        className="button button-primary"
        type="submit"
        disabled={sending}
      >
        {sending ? 'Sending…' : 'Send message'}
        <Send size={16} />
      </button>
    </form>
  )
}

/* =========================================
   HOME PAGE
========================================= */

function HomePage() {
  const {
    liveProjects,
    liveBlogs,
    contentLoading,
    contentError,
  } = usePortfolioContent()

  return (
    <>
      <Navigation />

      <main>
        <section className="hero-section" id="home">
          <div className="hero-inner">
            <div className="hero-copy">
              <span className="hero-kicker">
                <span className="status-dot" />
                Open to opportunities
              </span>

              <h1>
                Hi, I’m <span className="name-highlight">Sophie</span>
                <br />
                a <TypingRole />
              </h1>

              <p className="hero-description">
                I create modern, responsive, and thoughtful web experiences.
                I enjoy turning ideas into digital products that feel as good
                to use as they look.
              </p>

              <div className="hero-actions">
                <a className="button button-primary" href="#projects">
                  View my work <ArrowRight size={17} />
                </a>

                <a
                  className="button button-outline"
                  href="/sophie-cv.html"
                  download
                >
                  Download CV <Download size={16} />
                </a>
              </div>

              <div className="hero-socials" aria-label="Social links">
                <span>Find me on</span>

                <a
                  href="https://github.com/nyiramigishasophie0-lab"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                >
                  <Code2 size={17} />
                </a>

                <a href="#contact" aria-label="Email Sophie">
                  <Mail size={17} />
                </a>
              </div>
            </div>

            <div className="hero-art" aria-label="Portrait of Sophie">
              <div className="portrait-frame">
                <img
                  src="/sophie.pic-removebg-preview.png"
                  alt="Sophie NYIRAMIGISHA"
                />
              </div>

              <div className="floating-note note-code">
                <Code2 size={16} /> Code with care
              </div>

              <div className="floating-note note-design">
                <Palette size={16} /> Design with purpose
              </div>

              <span className="hero-spark hero-spark-one">✳</span>
              <span className="hero-spark hero-spark-two">✦</span>
            </div>

            <a href="#about" className="scroll-cue">
              <ArrowDown size={16} /> Scroll to explore
            </a>
          </div>
        </section>

        <section className="section about-section" id="about">
          <div className="section-container about-layout">
            <div className="about-mark">
              <img
                className="about-portrait"
                src="/sophie.pic-removebg-preview.png"
                alt="Sophie NYIRAMIGISHA"
              />

              <div className="about-stamp">
                <span>Curious mind</span>
                <span>Creative heart</span>
              </div>
            </div>

            <div className="about-copy">
              <SectionHeading
                eyebrow="A little about me"
                title="Building for people,"
                highlight="one idea at a time."
              />

              <p>
                I’m Sophie NYIRAMIGISHA, an aspiring frontend developer and
                UI/UX designer with a passion for making the web feel simple,
                useful, and welcoming. I enjoy bringing a design to life with
                thoughtful details and clean, accessible interfaces.
              </p>

              <p>
                My programming journey is grounded in curiosity and hands-on
                practice. From learning the foundations of web development to
                building projects with React, I’m always exploring, asking
                questions, and finding ways to grow.
              </p>

              <p>
                I believe every project is an opportunity to learn something
                new and create something meaningful. I’m excited to keep
                building, collaborating, and shaping my path in technology.
              </p>

              <a className="text-link" href="#contact">
                More about working together <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="section-container">
            <SectionHeading
              eyebrow="What I can do"
              title="Services &"
              highlight="focus areas"
            />

            <p className="section-lead">
              From the first sketch to the final details, I care about
              building digital experiences that work beautifully.
            </p>

            <div className="service-grid">
              {services.map((service, index) => {
                const Icon = [
                  Layers3,
                  Code2,
                  BriefcaseBusiness,
                  Palette,
                ][index]

                return (
                  <article className="service-card" key={service.title}>
                    <span className="service-icon">
                      <Icon size={21} />
                    </span>

                    <span className="service-number">
                      0{index + 1}
                    </span>

                    <h3>{service.title}</h3>
                    <p>{service.description}</p>

                    <span className="service-arrow">
                      <ArrowUpRight size={17} />
                    </span>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section className="section skills-section" id="skills">
          <div className="section-container skills-layout">
            <div>
              <SectionHeading
                eyebrow="Tools in my toolkit"
                title="Skills &"
                highlight="technologies"
              />

              <p className="section-lead">
                A growing toolkit for designing, building, and improving
                web experiences.
              </p>
            </div>

            <div className="skill-grid">
              {skills.map((skill) => (
                <div className="skill-chip" key={skill.name}>
                  <span className={`skill-mark ${skill.color}`}>
                    {skill.mark}
                  </span>
                  <span>{skill.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section education-section" id="education">
          <div className="section-container">
            <SectionHeading
              eyebrow="Learning never stops"
              title="My"
              highlight="education"
            />

            <p className="section-lead">
              The places and programs shaping my journey in technology.
            </p>

            <div className="education-list">
              {education.map((item) => (
                <article className="education-item" key={item.school}>
                  <span className="education-icon">
                    <GraduationCap size={20} aria-hidden="true" />
                  </span>

                  <span className="education-years">
                    {item.years}
                  </span>

                  <div className="education-main">
                    <h3>{item.school}</h3>
                    <p>{item.program}</p>
                  </div>

                  <span className="education-type">
                    {item.type}
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* PROJECTS FROM SUPABASE */}

        <section className="section projects-section" id="projects">
          <div className="section-container">
            <div className="section-heading-row">
              <div>
                <SectionHeading
                  eyebrow="A few things I’ve made"
                  title="Selected"
                  highlight="projects"
                />

                <p className="section-lead">
                  Small ideas, real practice, and plenty of learning
                  along the way.
                </p>
              </div>

              <a
                className="button button-outline desktop-only"
                href="https://github.com/nyiramigishasophie0-lab"
                target="_blank"
                rel="noreferrer"
              >
                More on GitHub <ArrowUpRight size={16} />
              </a>
            </div>

            {contentError && (
              <p className="content-notice" role="status">
                {contentError}
              </p>
            )}

            {contentLoading ? (
              <div className="content-loading">
                <LoaderCircle className="spin" size={22} />
                <span>Loading projects...</span>
              </div>
            ) : liveProjects.length > 0 ? (
              <div className="project-grid">
                {liveProjects.map((project) => (
                  <ProjectCard
                    project={project}
                    key={project.id || project.title}
                  />
                ))}
              </div>
            ) : (
              <div className="content-empty">
                <Code2 size={30} />
                <h3>No projects available yet</h3>
                <p>New projects will appear here when they are published.</p>
              </div>
            )}
          </div>
        </section>

        {/* BLOGS FROM SUPABASE */}

        <section className="section blog-section" id="blog">
          <div className="section-container">
            <SectionHeading
              eyebrow="Notes from my journey"
              title="Thoughts &"
              highlight="stories"
            />

            <p className="section-lead">
              A few reflections on learning, making, and staying curious.
            </p>

            {contentError && (
              <p className="content-notice" role="status">
                {contentError}
              </p>
            )}

            {contentLoading ? (
              <div className="content-loading">
                <LoaderCircle className="spin" size={22} />
                <span>Loading blogs...</span>
              </div>
            ) : liveBlogs.length > 0 ? (
              <div className="blog-grid">
                {liveBlogs.map((blog) => (
                  <BlogCard
                    blog={blog}
                    key={blog.id || blog.title}
                  />
                ))}
              </div>
            ) : (
              <div className="content-empty">
                <Mail size={30} />
                <h3>No blog posts available yet</h3>
                <p>New blog posts will appear here when they are published.</p>
              </div>
            )}
          </div>
        </section>

        <section className="section contact-section" id="contact">
          <div className="section-container contact-layout">
            <div className="contact-copy">
              <SectionHeading
                eyebrow="Let’s make something"
                title="Get in"
                highlight="touch"
              />

              <p className="section-lead">
                Have an idea, a question, or an opportunity to share?
                I’d love to hear from you.
              </p>

              <a className="contact-email" href="#contact-form">
                <Mail size={18} />
                Send me a note
                <ArrowUpRight size={15} />
              </a>

              <address
                className="contact-details"
                aria-label="Contact details"
              >
                <div>
                  <UserRound size={16} />
                  <span>Nyiramigisha Sophie</span>
                </div>

                <div>
                  <Mail size={16} />
                  <a href="mailto:nyiramigishasophie0@gmail.com">
                    nyiramigishasophie0@gmail.com
                  </a>
                </div>

                <div>
                  <MapPin size={16} />
                  <span>Kigali, Rwanda</span>
                </div>

                <div>
                  <Phone size={16} />
                  <a href="tel:0793652063">0793652063</a>
                </div>
              </address>

              <div className="contact-aside">
                <span className="contact-aside-icon">
                  <Sparkles size={19} />
                </span>

                <span>
                  I’m always happy to connect with curious people and
                  creative teams.
                </span>
              </div>
            </div>

            <ContactForm />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="section-container footer-inner">
          <a className="brand" href="#home">
          
          </a>

          <p>
            Made with curiosity and care
            <span>
              © {new Date().getFullYear()} Sophie NYIRAMIGISHA
            </span>
          </p>

          <a
            className="back-top"
            href="#home"
            aria-label="Back to top"
          >
            <ArrowDown size={15} />
          </a>
        </div>
      </footer>

      <ChatWidget />
    </>
  )
}

/* =========================================
   ROUTES
========================================= */

function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="access-page">
          <div className="access-loading">
            <LoaderCircle className="spin" size={24} />
            <span>Loading secure workspace…</span>
          </div>
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedAdmin>
              <AdminDashboard />
            </ProtectedAdmin>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </Suspense>
  )
}

/* =========================================
   MAIN APP
========================================= */

function App() {
  const [connectionStatus, setConnectionStatus] = useState(
    'Checking Supabase...',
  )

  useEffect(() => {
    let active = true

    async function checkConnection() {
      try {
        const result = await testSupabaseConnection()

        if (active) {
          setConnectionStatus(result.message)
          console.log('Supabase connection:', result)
        }
      } catch (error) {
        console.error('Supabase connection test failed:', error)

        if (active) {
          setConnectionStatus('Supabase connection failed.')
        }
      }
    }

    checkConnection()

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <div
        style={{
          position: 'fixed',
          bottom: '10px',
          right: '10px',
          zIndex: 9999,
          background: '#22174C',
          color: '#F5C518',
          padding: '10px 15px',
          borderRadius: '8px',
          fontSize: '12px',
        }}
      >
        {connectionStatus}
      </div>

      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </>
  )
}

export default App;
