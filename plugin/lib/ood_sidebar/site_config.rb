# frozen_string_literal: true

module OodSidebar
  # The site's settings, from the ood_sidebar key of the dashboard configuration
  # (ondemand.d). Anything missing or malformed takes its default.
  class SiteConfig
    LAYOUTS = %w[navbar sidebar].freeze
    FOOTERS = %w[auto show hide].freeze

    KEYS = %w[enabled lock slash_shortcut default_layout footer].freeze

    # warnings: what in the site's settings was not understood and so ignored
    attr_reader :default_layout, :footer, :warnings

    def self.from(raw)
      config = new(raw.is_a?(Hash) ? raw : {})
      config.warnings << "ood_sidebar must be a set of settings, not #{raw.inspect}; defaults used" unless raw.nil? || raw.is_a?(Hash)
      config
    end

    def initialize(raw)
      h = raw.to_h { |k, v| [k.to_s, v] }
      @warnings = (h.keys - KEYS).map { |k| "unknown setting #{k.inspect} ignored" }
      @raw = h
      @enabled = bool('enabled', true)
      @lock = bool('lock', false)
      @slash_shortcut = bool('slash_shortcut', true)
      @default_layout = one_of('default_layout', LAYOUTS, 'navbar')
      @footer = one_of('footer', FOOTERS, 'auto')
    end

    def enabled? = @enabled
    def lock? = @lock
    def slash_shortcut? = @slash_shortcut

    # The settings in effect, for the start-up log line.
    def summary
      "enabled: #{@enabled}, default_layout: #{@default_layout}, lock: #{@lock}, slash_shortcut: #{@slash_shortcut}, footer: #{@footer}"
    end

    private

    TRUE = [true, 'true', 'yes', 'on', 1, '1'].freeze
    FALSE = [false, 'false', 'no', 'off', 0, '0'].freeze

    def bool(key, default)
      value = @raw[key]
      value = value.strip.downcase if value.is_a?(String)
      return true if TRUE.include?(value)
      return false if FALSE.include?(value)

      ignored(key, default) unless value.nil?
      default
    end

    def one_of(key, allowed, default)
      value = @raw[key]
      v = value.is_a?(Symbol) ? value.to_s : value
      return v if allowed.include?(v)

      ignored(key, default, allowed) unless value.nil?
      default
    end

    def ignored(key, default, allowed = %w[true false])
      @warnings << "#{key}: #{@raw[key].inspect} is not one of #{allowed.join(', ')}; using #{default}"
    end
  end
end
