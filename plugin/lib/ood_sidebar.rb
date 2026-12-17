# frozen_string_literal: true

# An opt-in sidebar layout for the Open OnDemand dashboard, installed as a
# dashboard plugin. See README.md.
module OodSidebar
  VERSION = '0.1.0'
  ROOT = File.expand_path('..', __dir__)
  SIDEBAR_VIEWS = File.join(ROOT, 'sidebar_views')
  FAULT_LOG_LIMIT = 20

  class << self
    # The site's settings (ondemand.d, key ood_sidebar). Read once per PUN.
    def site_config
      @site_config ||= SiteConfig.from(::Configuration.config[:ood_sidebar])
    end

    def ready!
      @ready = true
    end

    def disable!(reason, level: :warn)
      @ready = false
      @disabled_reason = reason.to_s
      log(level, "disabled: #{@disabled_reason}")
    end

    # A fault that repeats on every page is logged a few times, then once more
    # to say so, so a broken sidebar cannot flood the log.
    def log_fault(message)
      # Counted per kind of message, so one noisy fault cannot hide another.
      kind = message.to_s[0, 60]
      @faults ||= Hash.new(0)
      count = (@faults[kind] += 1)
      log(:warn, message) if count <= FAULT_LOG_LIMIT
      log(:warn, 'further messages like the last one are not logged until the dashboard restarts') if count == FAULT_LOG_LIMIT
    end

    # True until start-up has finished cleanly, and after any start-up fault.
    def disabled?
      !@ready
    end

    def disabled_reason
      @disabled_reason
    end

    def log(level, message)
      Rails.logger.public_send(level, "ood-sidebar: #{message}")
    rescue StandardError
      nil
    end
  end
end
