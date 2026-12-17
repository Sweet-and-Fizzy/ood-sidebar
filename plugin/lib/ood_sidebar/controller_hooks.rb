# frozen_string_literal: true

module OodSidebar
  # Decides, per request, whether this page is drawn with the sidebar. When it
  # is, the request (and only this request) is given the derived layout. Any
  # doubt or fault leaves the classic layout. The request's format is not
  # tested here: a layout is only looked up when a page is being drawn, and a
  # request that accepts anything ("*/*") is not reported as HTML.
  module ControllerHooks
    private

    def ood_sidebar_before
      @ood_sidebar_active = false
      return if OodSidebar.disabled? || DerivedLayout.current.nil?
      return if @ood_sidebar_force_classic || @user_configuration.nil?
      return if respond_to?(:turbo_frame_request?, true) && turbo_frame_request?
      # Core hides the navigation on its 500 page in case the navigation is the fault.
      return if is_a?(::ErrorsController) && action_name == 'internal_server_error'

      choice = LayoutChoice.effective(site: OodSidebar.site_config, user_value: UserStore.read(@user_configuration))
      return unless choice == 'sidebar'

      prepend_view_path(OodSidebar::SIDEBAR_VIEWS)
      @ood_sidebar_active = true
    rescue ScriptError, StandardError => e
      @ood_sidebar_active = false
      OodSidebar.log_fault("classic layout for this request: #{e.class}: #{e.message.to_s.lines.first.to_s.strip}")
    end
  end
end
