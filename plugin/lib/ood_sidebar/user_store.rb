# frozen_string_literal: true

module OodSidebar
  # Reads and saves the user's layout in the dashboard's own settings file,
  # through the dashboard's own store, so the rest of the file is merged, not
  # replaced.
  module UserStore
    KEY = :ood_sidebar_layout

    # @param user_configuration [#user_settings] the request's UserConfiguration,
    #   which has already read the settings file
    def self.read(user_configuration)
      user_configuration.user_settings[KEY]
    end

    class Unreadable < IOError; end

    # Open OnDemand treats a settings file it cannot parse as empty, and would
    # then write back only the new value, losing everything else in the file.
    # Refuse to save over a file like that.
    def self.check_readable!(path)
      return unless File.exist?(path) && File.size(path).positive?

      parsed = YAML.safe_load(File.read(path))
      raise Unreadable, "#{path} is not a set of settings" unless parsed.nil? || parsed.is_a?(Hash)
    rescue Psych::Exception => e
      raise Unreadable, "#{path} could not be read: #{e.message.to_s.lines.first.to_s.strip}"
    end

    def self.write(value, store: default_store, path: nil)
      raise ArgumentError, "not a layout: #{value.inspect}" unless LayoutChoice.valid?(value)

      check_readable!(path) if path

      store.update_user_settings({ KEY => value.to_s })
    end

    # Hosts with UserCustomization keep one copy of the settings for the life of
    # the process and write that whole copy back. Saving through a second store
    # would be undone by its next write, and its copy may itself be behind the
    # file, so drop its copy first and save through it.
    def self.default_store
      return refreshed(::UserCustomization.instance) if defined?(::UserCustomization) && ::UserCustomization.respond_to?(:instance)

      Class.new { include ::UserSettingStore }.new
    end

    def self.refreshed(store)
      store.instance_variable_set(:@user_settings, nil) if store.instance_variable_defined?(:@user_settings)
      store
    end
  end
end
