# frozen_string_literal: true

require 'test_helper'

# The navigation helper, the sidebar, top bar, link and search templates, the
# stylesheet and the script are written so they could move into Open OnDemand
# itself. They must not reach into the parts that exist only because this is a
# plugin.
class LayersTest < Minitest::Test
  ROOT = File.expand_path('../..', __dir__)
  PORTABLE = %w[
    plugin/lib/ood_sidebar/nav_helper.rb
    plugin/views/ood_sidebar/_sidebar.html.erb plugin/views/ood_sidebar/_topbar.html.erb
    plugin/views/ood_sidebar/_side_link.html.erb plugin/views/ood_sidebar/_palette.html.erb
    public/ood-sidebar.css public/ood-sidebar.js
  ].freeze
  ADAPTER = /DerivedLayout|UserStore|SiteConfig|ControllerHooks|Boot\b|ShellHelper|OodSidebar(\.|::)|@ood_sidebar_(active|prepared|force)|ood_sidebar_(prepare|shell_html|body_attrs|asset_url|footer_hidden|stock_footer|layout_path)/

  def test_portable_files_do_not_use_the_adapter
    PORTABLE.each do |file|
      hits = File.readlines(File.join(ROOT, file)).grep(ADAPTER)
      assert_empty hits, "#{file} reaches into the adapter: #{hits.first}"
    end
  end

  def test_no_inline_styles_or_scripts_in_templates
    Dir[File.join(ROOT, 'plugin/views/**/*.erb')].each do |file|
      src = File.read(file)
      refute_match(/\sstyle=/, src, file)
      refute_match(/<script/, src, file)
      refute_match(/\son[a-z]+=/, src, file)
    end
  end

  def test_script_builds_dom_without_html_strings
    refute_match(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/, File.read(File.join(ROOT, 'public/ood-sidebar.js')))
  end

  def test_version_file_matches_module
    require 'ood_sidebar'
    assert_equal File.read(File.join(ROOT, 'VERSION')).strip, OodSidebar::VERSION
  end
end
