# frozen_string_literal: true

module OodSidebar
  # View helpers that connect the derived layout to the sidebar partials. The
  # layout calls ood_sidebar_prepare first; it draws the whole shell up front,
  # inside one rescue, so a page is either fully sidebar or fully classic.
  module ShellHelper
    Prepared = Struct.new(:html, :body_attrs, :css, :script)

    def ood_sidebar_prepare
      @ood_sidebar_prepared = nil
      return nil unless @ood_sidebar_active

      html = render(partial: 'ood_sidebar/shell')
      classes = ['ws']
      classes << 'ws-footer-hide' if ood_sidebar_footer_hidden?
      attrs = tag.attributes(class: classes.join(' '), data: { ws_slash: OodSidebar.site_config.slash_shortcut?.to_s })
      prepared = Prepared.new(
        html, safe_join([' ', attrs]),
        ood_sidebar_asset_url('ood-sidebar.css'),
        { src: ood_sidebar_asset_url('ood-sidebar.js'), type: '' }
      ).freeze
      ood_sidebar_accent_style
      @ood_sidebar_prepared = prepared
      nil
    rescue ScriptError, StandardError => e
      @ood_sidebar_prepared = nil
      OodSidebar.log_fault("classic layout for this page: #{e.class}: #{e.message.to_s.lines.first.to_s.strip}")
      nil
    end

    def ood_sidebar_shell_html
      @ood_sidebar_prepared&.html
    end

    def ood_sidebar_body_attrs
      @ood_sidebar_prepared&.body_attrs
    end

    # The host layout writes a tag for each of these, after its own stylesheet
    # and script. The plugin's are added only on a page that has the sidebar.
    def custom_css_paths
      paths = super
      @ood_sidebar_prepared ? paths + [@ood_sidebar_prepared.css] : paths
    end

    def custom_javascript_paths
      paths = super
      @ood_sidebar_prepared ? paths + [@ood_sidebar_prepared.script] : paths
    end

    def ood_sidebar_asset_url(name)
      "#{File.join(@user_configuration.public_url.to_s, 'ood-sidebar', name)}?v=#{OodSidebar::VERSION}"
    end

    def ood_sidebar_can_switch?
      !OodSidebar.site_config.lock?
    end

    def ood_sidebar_slash?
      OodSidebar.site_config.slash_shortcut?
    end

    # A stock footer only repeats what the sidebar already shows, so it is
    # hidden. A footer the site has replaced is kept: it may carry links the
    # site is obliged to show.
    def ood_sidebar_footer_hidden?
      case OodSidebar.site_config.footer
      when 'hide' then true
      when 'show' then false
      else ood_sidebar_stock_footer?
      end
    end

    private

    def ood_sidebar_stock_footer?
      template = lookup_context.find_all('footer', ['layouts'], true).first
      return false if template.nil?

      path = Pathname.new(template.identifier.to_s)
      path = Rails.root.join(path) if path.relative?
      path.exist? && path.realpath.to_s.start_with?("#{Rails.root.realpath}/")
    end

    # A site's brand colour becomes the accent when white text is readable on
    # it. Light mode only: the dark palette derives its own accent.
    def ood_sidebar_accent_style
      accent = Accent.for(@user_configuration.brand_bg_color)
      return if accent.nil?

      css = "html:not([data-bs-theme=\"dark\"]) body.ws{--ws-accent:#{accent}}"
      content_for(:head, content_tag(:style, css.html_safe, nonce: content_security_policy_nonce))
    end
  end
end
