# frozen_string_literal: true

# ood-sidebar: an opt-in sidebar layout for the dashboard.
# This file only schedules the plugin's start-up. It is kept short and names no
# plugin class directly, because nothing in Open OnDemand guards a plugin
# initializer: a fault here would stop the dashboard starting. Everything that
# can fail runs later, inside the rescue below, and a failure leaves every page
# on the classic layout.
begin
  ood_sidebar_root = File.expand_path('..', __dir__)
  # Open OnDemand loads every directory under plugins/, whatever its name. A
  # second copy of this plugin (a backup, say) would declare the same routes
  # again, which stops the dashboard starting. Only the first copy runs.
  if Object.const_defined?(:OOD_SIDEBAR_LOADED_FROM)
    warn "ood-sidebar: a second copy at #{ood_sidebar_root} was ignored (already loaded from #{OOD_SIDEBAR_LOADED_FROM})"
    raise StopIteration
  end
  OOD_SIDEBAR_LOADED_FROM = ood_sidebar_root
  Rails.application.config.i18n.load_path += Dir[File.join(ood_sidebar_root, 'locales', '*.yml')]

  Rails.application.routes.prepend do
    get 'settings/layout', to: 'ood_sidebar/layouts#show', as: :ood_sidebar_layout
    post 'settings/layout', to: 'ood_sidebar/layouts#update'
  end

  Rails.application.config.to_prepare do
    OodSidebar::Boot.run
  rescue ScriptError, StandardError => e
    Rails.logger.error("ood-sidebar: disabled: #{e.class}: #{e.message.to_s.lines.first.to_s.strip}")
  end
rescue StopIteration
  nil
rescue ScriptError, StandardError => e
  warn "ood-sidebar: not loaded: #{e.class}: #{e.message}"
end
