// UI utility functions for AI Context Saver
class UIHelper {
  constructor() {
    this.themes = {
      light: {
        primary: "#3b82f6",
        secondary: "#6b7280",
        success: "#10b981",
        danger: "#ef4444",
        warning: "#f59e0b",
        background: "#ffffff",
        surface: "#f8fafc",
        text: "#1f2937",
        textSecondary: "#6b7280",
      },
      dark: {
        primary: "#3b82f6",
        secondary: "#9ca3af",
        success: "#10b981",
        danger: "#ef4444",
        warning: "#f59e0b",
        background: "#111827",
        surface: "#1f2937",
        text: "#f9fafb",
        textSecondary: "#d1d5db",
      },
    }
  }

  // Create notification element
  createNotification(message, type = "info", duration = 3000) {
    const notification = document.createElement("div")
    notification.className = `ai-context-notification ${type}`
    notification.textContent = message

    document.body.appendChild(notification)

    // Auto remove
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification)
      }
    }, duration)

    return notification
  }

  // Create loading spinner
  createLoadingSpinner(size = 16) {
    const spinner = document.createElement("div")
    spinner.className = "loading-spinner"
    spinner.style.width = `${size}px`
    spinner.style.height = `${size}px`
    return spinner
  }

  // Create modal backdrop
  createModalBackdrop() {
    const backdrop = document.createElement("div")
    backdrop.className = "modal-backdrop"
    backdrop.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
    `
    return backdrop
  }

  // Format date for display
  formatDate(dateString) {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now - date)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 1) {
      return "Today"
    } else if (diffDays === 2) {
      return "Yesterday"
    } else if (diffDays <= 7) {
      return `${diffDays - 1} days ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  // Format file size
  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes"

    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  // Truncate text
  truncateText(text, maxLength = 100) {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + "..."
  }

  // Get site icon
  getSiteIcon(domain) {
    const icons = {
      chatgpt: "🤖",
      claude: "🧠",
      gemini: "✨",
      perplexity: "🔍",
      grok: "🚀",
    }
    return icons[domain] || "💬"
  }

  // Get site color
  getSiteColor(domain) {
    const colors = {
      chatgpt: "#10a37f",
      claude: "#cc785c",
      gemini: "#4285f4",
      perplexity: "#20808d",
      grok: "#1da1f2",
    }
    return colors[domain] || "#6b7280"
  }

  // Create progress bar
  createProgressBar(percentage) {
    const container = document.createElement("div")
    container.className = "progress-container"
    container.style.cssText = `
      width: 100%;
      height: 8px;
      background: #e5e7eb;
      border-radius: 4px;
      overflow: hidden;
    `

    const bar = document.createElement("div")
    bar.className = "progress-bar"
    bar.style.cssText = `
      height: 100%;
      background: #3b82f6;
      width: ${percentage}%;
      transition: width 0.3s ease;
    `

    container.appendChild(bar)
    return container
  }

  // Create badge
  createBadge(text, type = "default") {
    const badge = document.createElement("span")
    badge.className = `badge badge-${type}`
    badge.textContent = text

    const colors = {
      default: { bg: "#f3f4f6", text: "#374151" },
      primary: { bg: "#3b82f6", text: "#ffffff" },
      success: { bg: "#10b981", text: "#ffffff" },
      warning: { bg: "#f59e0b", text: "#ffffff" },
      danger: { bg: "#ef4444", text: "#ffffff" },
    }

    const color = colors[type] || colors.default
    badge.style.cssText = `
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      background: ${color.bg};
      color: ${color.text};
      text-transform: uppercase;
    `

    return badge
  }

  // Animate element
  animateElement(element, animation, duration = 300) {
    return new Promise((resolve) => {
      element.style.animation = `${animation} ${duration}ms ease`

      setTimeout(() => {
        element.style.animation = ""
        resolve()
      }, duration)
    })
  }

  // Debounce function
  debounce(func, wait) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }

  // Throttle function
  throttle(func, limit) {
    let inThrottle
    return function () {
      const args = arguments
      
      if (!inThrottle) {
        func.apply(this, args)
        inThrottle = true
        setTimeout(() => (inThrottle = false), limit)
      }
    }
  }

  // Copy to clipboard
  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement("textarea")
      textArea.value = text
      textArea.style.position = "fixed"
      textArea.style.left = "-999999px"
      textArea.style.top = "-999999px"
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()

      try {
        document.execCommand("copy")
        document.body.removeChild(textArea)
        return true
      } catch (err) {
        document.body.removeChild(textArea)
        return false
      }
    }
  }

  // Detect system theme
  getSystemTheme() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  }

  // Apply theme
  applyTheme(theme) {
    if (theme === "auto") {
      theme = this.getSystemTheme()
    }

    document.body.setAttribute("data-theme", theme)

    // Update CSS custom properties
    const colors = this.themes[theme]
    if (colors) {
      const root = document.documentElement
      Object.entries(colors).forEach(([key, value]) => {
        root.style.setProperty(`--color-${key}`, value)
      })
    }
  }

  // Create tooltip
  createTooltip(element, text, position = "top") {
    const tooltip = document.createElement("div")
    tooltip.className = "tooltip"
    tooltip.textContent = text
    tooltip.style.cssText = `
      position: absolute;
      background: #1f2937;
      color: white;
      padding: 6px 8px;
      border-radius: 4px;
      font-size: 12px;
      white-space: nowrap;
      z-index: 10001;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s ease;
    `

    element.addEventListener("mouseenter", () => {
      document.body.appendChild(tooltip)

      const rect = element.getBoundingClientRect()
      const tooltipRect = tooltip.getBoundingClientRect()

      let top, left

      switch (position) {
        case "top":
          top = rect.top - tooltipRect.height - 8
          left = rect.left + (rect.width - tooltipRect.width) / 2
          break
        case "bottom":
          top = rect.bottom + 8
          left = rect.left + (rect.width - tooltipRect.width) / 2
          break
        case "left":
          top = rect.top + (rect.height - tooltipRect.height) / 2
          left = rect.left - tooltipRect.width - 8
          break
        case "right":
          top = rect.top + (rect.height - tooltipRect.height) / 2
          left = rect.right + 8
          break
      }

      tooltip.style.top = `${top}px`
      tooltip.style.left = `${left}px`
      tooltip.style.opacity = "1"
    })

    element.addEventListener("mouseleave", () => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip)
      }
    })
  }
}

// Export for use in other modules
if (typeof module !== "undefined" && module.exports) {
  module.exports = UIHelper
}
