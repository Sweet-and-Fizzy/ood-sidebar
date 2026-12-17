# frozen_string_literal: true

require 'find'

module OodSidebar
  # Start-up wiring, run once the application's classes can be loaded. Any
  # fault here leaves the plugin disabled and the dashboard on the classic
  # layout. Routes are not drawn yet at this point, so nothing here may call a
  # route helper.
  module Boot
    class Unsafe < StandardError; end

    def self.run
      return OodSidebar.disable!('switched off in the site configuration (ood_sidebar.enabled)', level: :info) unless OodSidebar.site_config.enabled?

      check_host!
      check_ownership!(OodSidebar::ROOT) if Rails.env.production?
      DerivedLayout.build!(::ApplicationController.view_paths)
      # Load every file now, inside this method's rescue, so a damaged one
      # switches the plugin off at start-up and not on each page.
      [LayoutChoice, UserStore, Accent, SiteConfig, LayoutsController]
      ::ApplicationController.helper(NavHelper, ShellHelper)
      ::ApplicationController.include(ControllerHooks)
      ::ApplicationController.before_action(:ood_sidebar_before)
      OodSidebar.ready!
      OodSidebar.site_config.warnings.each { |w| OodSidebar.log(:warn, "site configuration: #{w}") }
      OodSidebar.log(:info, "#{VERSION} ready (host header: #{DerivedLayout.kind}; UserCustomization: #{defined?(::UserCustomization) ? 'yes' : 'no'}; #{OodSidebar.site_config.summary})")
    rescue DerivedLayout::Unrecognised => e
      DerivedLayout.reset!
      OodSidebar.disable!("host layout not recognised: #{e.message}")
    rescue ScriptError, StandardError => e
      DerivedLayout.reset!
      OodSidebar.disable!("#{e.class}: #{e.message.to_s.lines.first.to_s.strip}")
    end

    # The per-request view path is only cheap where Rails keeps one resolver
    # per directory (7.1 on), and the plugin is written for Open OnDemand 4.2,
    # which runs Rails 7.2. Older hosts are refused.
    def self.check_host!
      return if defined?(::ActionView::PathRegistry) && Rails.gem_version >= Gem::Version.new('7.2')

      raise Unsafe, "needs Open OnDemand 4.2 or later (Rails 7.2); this is Rails #{Rails.version}"
    end

    # Open OnDemand only uses plugin files owned by root, but it checks just the
    # top of three directories. The plugin adds a view path of its own, so it
    # holds the whole of its tree to the same rule, and also refuses files that
    # others could rewrite.
    def self.check_ownership!(root)
      Find.find(root) do |path|
        stat = File.lstat(path)
        raise Unsafe, "#{path} is not owned by root" unless stat.uid.zero?
        raise Unsafe, "#{path} is writable by group or others" if !stat.symlink? && (stat.mode & 0o022).positive?
      end
    end
  end
end
