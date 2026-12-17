# frozen_string_literal: true

module OodSidebar
  # Which layout a user gets: the site can switch the plugin off or lock the
  # layout; otherwise the user's saved choice wins over the site default.
  module LayoutChoice
    VALUES = %w[navbar sidebar].freeze

    def self.valid?(value)
      (value.is_a?(String) || value.is_a?(Symbol)) && VALUES.include?(value.to_s)
    end

    def self.effective(site:, user_value:)
      return 'navbar' unless site.enabled?
      return site.default_layout if site.lock?

      valid?(user_value) ? user_value.to_s : site.default_layout
    end
  end
end
