# frozen_string_literal: true

require 'test_helper'
require 'ood_sidebar/site_config'
require 'ood_sidebar/layout_choice'
require 'ood_sidebar/accent'

class SiteConfigTest < Minitest::Test
  SC = OodSidebar::SiteConfig
  LC = OodSidebar::LayoutChoice
  AC = OodSidebar::Accent

  def assert_defaults(c)
    assert c.enabled?
    refute c.lock?
    assert c.slash_shortcut?
    assert_equal 'navbar', c.default_layout
    assert_equal 'auto', c.footer
  end

  def test_defaults_for_junk
    [nil, 'junk', [], 42, {}, { 'nope' => 1 }].each { |raw| assert_defaults SC.from(raw) }
  end

  def test_reads_symbol_and_string_keys
    c = SC.from(enabled: false, 'lock' => true, slash_shortcut: 'false', default_layout: :sidebar, 'footer' => 'hide')
    refute c.enabled?
    assert c.lock?
    refute c.slash_shortcut?
    assert_equal 'sidebar', c.default_layout
    assert_equal 'hide', c.footer
  end

  def test_malformed_values_take_defaults
    assert_defaults SC.from(enabled: 'maybe', lock: 7, slash_shortcut: nil, default_layout: 'Sidebar', footer: 'gone')
  end

  def test_effective
    on = SC.from(default_layout: 'navbar')
    assert_equal 'sidebar', LC.effective(site: on, user_value: 'sidebar')
    assert_equal 'sidebar', LC.effective(site: on, user_value: :sidebar)
    assert_equal 'navbar', LC.effective(site: on, user_value: nil)
    ['Sidebar', '', 42, ['sidebar'], { a: 1 }].each { |v| assert_equal 'navbar', LC.effective(site: on, user_value: v), v.inspect }
    assert_equal 'navbar', LC.effective(site: SC.from(default_layout: 'sidebar'), user_value: 'navbar')
    assert_equal 'sidebar', LC.effective(site: SC.from(default_layout: 'sidebar'), user_value: 'junk')
  end

  def test_lock_and_off
    assert_equal 'sidebar', LC.effective(site: SC.from(lock: true, default_layout: 'sidebar'), user_value: 'navbar')
    assert_equal 'navbar', LC.effective(site: SC.from(lock: true), user_value: 'sidebar')
    assert_equal 'navbar', LC.effective(site: SC.from(enabled: false, lock: true, default_layout: 'sidebar'), user_value: 'sidebar')
  end

  def test_valid
    assert LC.valid?('navbar')
    assert LC.valid?(:sidebar)
    [nil, '', 'Sidebar', 1, ['sidebar']].each { |v| refute LC.valid?(v), v.inspect }
  end

  def test_accent
    assert_equal '#005f85', AC.for('#005f85')
    assert_equal '#005f85', AC.for(' #005F85 ')
    assert_equal '#000000', AC.for('#000')
    ['#fff', '#ffd54a', 'red', '#12345', nil, '', '#000;}body{display:none', "#000\n}", 'rgb(0,0,0)'].each do |v|
      assert_nil AC.for(v), v.inspect
    end
  end
end

class AccentGroundTest < Minitest::Test
  # Readable on white but not as a link on the page background: not used.
  def test_borderline_colour_is_refused
    assert_nil OodSidebar::Accent.for('#767676')
    assert_nil OodSidebar::Accent.for('#707070')
    assert_equal '#666666', OodSidebar::Accent.for('#666666')
  end
end

class SiteConfigWarningsTest < Minitest::Test
  def test_typos_and_wrong_values_are_reported
    c = OodSidebar::SiteConfig.from('enbled' => false, 'footer' => false, 'default_layout' => 'Sidebar', 'lock' => 'maybe')
    assert c.enabled?
    assert_equal 4, c.warnings.size
    assert_match(/unknown setting "enbled"/, c.warnings.join("\n"))
    assert_match(/default_layout: "Sidebar" is not one of navbar, sidebar/, c.warnings.join("\n"))
  end

  def test_yes_no_strings_and_numbers_are_understood
    c = OodSidebar::SiteConfig.from('enabled' => 'No', 'lock' => 'yes', 'slash_shortcut' => 0)
    refute c.enabled?
    assert c.lock?
    refute c.slash_shortcut?
    assert_empty c.warnings
  end

  def test_not_a_hash_is_reported
    assert_equal 1, OodSidebar::SiteConfig.from('nonsense').warnings.size
    assert_empty OodSidebar::SiteConfig.from(nil).warnings
  end
end
