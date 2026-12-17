# frozen_string_literal: true

module OodSidebar
  # The Layout page: where a user chooses between the classic top bar and the
  # sidebar. It is always drawn in the classic layout, so it is also the way
  # back if the sidebar ever misbehaves.
  class LayoutsController < ::ApplicationController
    STATUSES = %w[saved invalid locked failed fault].freeze

    prepend_before_action { @ood_sidebar_force_classic = true }
    # A pending required announcement blanks every other page. This one must
    # keep working, as the dashboard's own settings endpoint does.
    skip_before_action :check_required_announcements, raise: false

    def show
      @site = OodSidebar.site_config
      @available = !OodSidebar.disabled?
      @switched_off = !@site.enabled?
      # When the plugin could not start, its other files may be the reason:
      # use none of them.
      @current = @available ? LayoutChoice.effective(site: @site, user_value: UserStore.read(@user_configuration)) : 'navbar'
      @status = STATUSES.include?(params[:status]) ? params[:status] : nil
    end

    def update
      site = OodSidebar.site_config
      status =
        if OodSidebar.disabled? && site.enabled?
          'fault'
        elsif OodSidebar.disabled? || site.lock?
          'locked'
        elsif !LayoutChoice.valid?(params[:layout])
          'invalid'
        else
          save(params[:layout])
        end
      redirect_to ood_sidebar_layout_path(status: status)
    end

    private

    # A home directory that is full or read-only must not become an error page.
    def save(layout)
      UserStore.write(layout, path: ::Configuration.user_settings_file.to_s)
      'saved'
    rescue SystemCallError, IOError => e
      OodSidebar.log(:warn, "could not save the layout: #{e.class}: #{e.message}")
      'failed'
    end
  end
end
