# frozen_string_literal: true

module OodSidebar
  # Turns the dashboard's navigation configuration (nav_bar, help_bar,
  # nav_categories, pinned apps) into sidebar sections. It reads the same
  # objects the classic top bar is drawn from, so a site's menu settings apply
  # to both layouts.
  module NavHelper
    # Menus about the user or the site, not places to go. They stay in the top bar.
    TOOL_PARTIALS = [
      'layouts/nav/develop_dropdown', 'layouts/nav/help_dropdown', 'layouts/nav/user', 'layouts/nav/log_out'
    ].freeze

    Section = Struct.new(:title, :links)

    # @return [Array<Section>] titled groups of links; a nil title means loose links
    def ood_sidebar_sections
      @ood_sidebar_sections ||= (@nav_bar.empty? ? ood_sidebar_default_sections : ood_sidebar_custom_sections).reject { |s| s.links.empty? }
    end

    # nav_bar entries such as 'help' or 'user' that a site put in its main menu
    def ood_sidebar_tool_items
      @nav_bar.select { |item| TOOL_PARTIALS.include?(item.partial_path) }
    end

    # True for the link that leads to the page being shown. Links to dashboard apps go
    # through apps/show/:name and redirect, so an exact URL match is not enough.
    def ood_sidebar_current?(url)
      path = URI(url.to_s).path.to_s
      here = request.path
      return path == ood_sidebar_files_current if path.start_with?("#{root_path}files/fs")
      return true if current_page?(url.to_s)

      name = path[%r{/apps/show/([^/]+)}, 1]
      return false if name.nil?

      target = URI(ood_sidebar_sys_apps.find { |app| app.name == name }&.url.to_s).path.to_s.chomp('/')
      target.start_with?(root_path) && target.length > root_path.length && (here == target || here.start_with?("#{target}/"))
    rescue URI::InvalidURIError, ActionController::UrlGenerationError
      false
    end

    private

    def ood_sidebar_sys_apps
      @ood_sidebar_sys_apps ||= SysRouter.apps
    end

    # Of the Files links (home, site and personal favourites), the one the folder or file
    # being shown sits under: the deepest match, or the first link when none contains it.
    def ood_sidebar_files_current
      return @ood_sidebar_files_current if defined?(@ood_sidebar_files_current)

      prefix = "#{root_path}files/"
      here = request.path.sub(%r{\A#{Regexp.escape(prefix)}edit(?=/)}, "#{prefix}fs")
      return @ood_sidebar_files_current = nil unless here.start_with?("#{prefix}fs")

      paths = ood_sidebar_sections.flat_map(&:links).map { |l| URI(l.url.to_s).path.to_s }.select { |p| p.start_with?("#{prefix}fs") }
      inside = paths.select { |p| here == p.chomp('/') || here.start_with?("#{p.chomp('/')}/") }
      @ood_sidebar_files_current = inside.max_by(&:length) || paths.first
    end

    # Pinned apps, as the classic menu shows them: up to the menu length the
    # site set, per subcategory, followed by All Apps.
    def ood_sidebar_featured_section
      return nil if @featured_group.blank?

      group = @featured_group
      links = OodAppGroup.groups_for(apps: group.apps, group_by: :subcategory, nav_limit: group.nav_limit).flat_map do |sub|
        sub.apps.take(sub.nav_limit).filter_map { |app| app.links.first }
      end
      Section.new(group.title, links + [NavBar::STATIC_LINKS[:all_apps]])
    end

    def ood_sidebar_default_sections
      sessions = NavBar::STATIC_LINKS[:sessions]
      show_sessions = Configuration.app_development_enabled? || @nav_groups.any?(&:has_batch_connect_apps?)
      sessions_placed = false

      featured = ood_sidebar_featured_section
      sections = [featured].compact
      sections += @nav_groups.map do |group|
        links = ood_sidebar_group_links(group)
        if show_sessions && group.has_batch_connect_apps? && !sessions_placed
          links += [sessions]
          sessions_placed = true
        end
        Section.new(group.title, links)
      end

      loose = []
      loose << sessions if show_sessions && !sessions_placed
      loose << NavBar::STATIC_LINKS[:all_apps] if @user_configuration.show_all_apps_link && featured.nil?
      sections << Section.new(nil, loose)
    end

    def ood_sidebar_custom_sections
      sections = []
      loose = nil
      add_loose = lambda do |link|
        if loose.nil?
          loose = Section.new(nil, [])
          sections << loose
        end
        loose.links << link
      end

      @nav_bar.each do |item|
        case item.partial_path
        when 'layouts/nav/link' then add_loose.call(item)
        when 'layouts/nav/all_apps' then add_loose.call(NavBar::STATIC_LINKS[:all_apps])
        when 'layouts/nav/sessions' then add_loose.call(NavBar::STATIC_LINKS[:sessions])
        when 'layouts/nav/group'
          sections << Section.new(item.title, ood_sidebar_group_links(item))
          loose = nil
        when 'layouts/nav/featured_apps'
          featured = ood_sidebar_featured_section
          next if featured.nil?

          sections << featured
          loose = nil
        end
      end
      sections
    end

    # Same order the dropdown uses: by subcategory, then the group's own sort setting.
    def ood_sidebar_group_links(group)
      OodAppGroup.groups_for(apps: group.apps, group_by: :subcategory, sort: group.sort).flat_map do |sub|
        sub.apps.flat_map(&:links)
      end
    end
  end
end
