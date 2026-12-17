# frozen_string_literal: true

require 'test_helper'
require 'yaml'
require 'ood_sidebar/layout_choice'
require 'ood_sidebar/user_store'

# Stands in for the dashboard's UserSettingStore: memoises a copy of the file
# and writes the whole copy back, exactly as the host does.
class FakeStore
  def initialize(file) = @file = file

  def user_settings
    @user_settings = @file.dup if @user_settings.nil?
    @user_settings.clone
  end

  def update_user_settings(new)
    user_settings
    @user_settings.merge!(new)
    @file.replace(@user_settings)
  end
end

class UserStoreTest < Minitest::Test
  US = OodSidebar::UserStore

  def test_write_merges
    file = { profile: 'a', announcements: { x: 1 } }
    US.write('sidebar', store: FakeStore.new(file))
    assert_equal({ profile: 'a', announcements: { x: 1 }, ood_sidebar_layout: 'sidebar' }, file)
  end

  def test_write_refuses_other_values
    file = {}
    ['purple', nil, '', 3].each { |v| assert_raises(ArgumentError) { US.write(v, store: FakeStore.new(file)) } }
    assert_empty file
  end

  def test_read
    conf = Struct.new(:user_settings).new({ ood_sidebar_layout: 'sidebar' })
    assert_equal 'sidebar', US.read(conf)
    assert_nil US.read(Struct.new(:user_settings).new({}))
  end

  # A long-lived store that read the file before someone else changed it must
  # not write its old copy back over that change.
  def test_long_lived_store_does_not_clobber
    file = { profile: 'a' }
    singleton = FakeStore.new(file)
    singleton.user_settings                      # loads its copy
    FakeStore.new(file).update_user_settings(announcements: { x: 1 }) # another writer
    US.write('sidebar', store: US.refreshed(singleton))
    assert_equal({ profile: 'a', announcements: { x: 1 }, ood_sidebar_layout: 'sidebar' }, file)
    singleton.update_user_settings(favorites: [1]) # its next write keeps the layout
    assert_equal 'sidebar', file[:ood_sidebar_layout]
    assert_equal({ x: 1 }, file[:announcements])
  end

  def test_refreshed_leaves_untouched_store_alone
    store = FakeStore.new({})
    assert_same store, US.refreshed(store)
    refute store.instance_variable_defined?(:@user_settings)
  end
end

class UserStoreReadableTest < Minitest::Test
  def with_file(text)
    require 'tempfile'
    require 'yaml'
    f = Tempfile.new('settings'); f.write(text); f.close
    yield f.path
  ensure
    f.unlink
  end

  def test_good_empty_and_missing_files_pass
    with_file("a: 1\n") { |p| assert_nil OodSidebar::UserStore.check_readable!(p) }
    with_file('') { |p| assert_nil OodSidebar::UserStore.check_readable!(p) }
    assert_nil OodSidebar::UserStore.check_readable!('/nonexistent/settings.yml')
  end

  def test_unparseable_file_is_refused
    ["a: [1\n", "- just\n- a list\n", "when: 2026-01-01\n", ":sym: 1\n"].each do |text|
      with_file(text) { |p| assert_raises(OodSidebar::UserStore::Unreadable, text) { OodSidebar::UserStore.check_readable!(p) } }
    end
  end
end
