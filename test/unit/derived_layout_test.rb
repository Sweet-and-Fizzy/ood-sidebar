# frozen_string_literal: true

require 'test_helper'
require 'ood_sidebar/derived_layout'

class DerivedLayoutTest < Minitest::Test
  DL = OodSidebar::DerivedLayout
  NAMES = %w[v4.2.0 v4.2.2 v4.2.6 master pr5480].freeze
  IF = '<% if ood_sidebar_shell_html %><%= ood_sidebar_shell_html %><% else %>'
  ENDIF = '<% end %>'

  def fixture(name) = File.read(File.join(FIXTURES, 'layouts', "#{name}.erb"))

  def strip(out)
    out.delete_prefix(DL::PRELUDE).sub(IF) { '' }.sub(DL::BODY_NEW) { DL::BODY }
       .sub(/(<\/header>|layouts\/header["']\s*%>)#{Regexp.escape(ENDIF)}/) { Regexp.last_match(1) }
  end

  # The original header, which must sit between the else and its closing end.
  def else_branch(out)
    after = out.split(IF, 2)[1]
    region = after.include?('</header>') ? after[0, after.index('</header>') + 9] : after[/\A.*?%>/m]
    assert after.start_with?(region + ENDIF), 'header region is not followed by the closing end'
    region
  end

  def test_each_fixture_transforms
    NAMES.each do |n|
      out = DL.transform(fixture(n))
      assert out.start_with?(DL::PRELUDE), n
      assert_equal 2, out.scan('ood_sidebar_shell_html').size, n
      assert_equal 1, out.scan('ood_sidebar_body_attrs').size, n
      assert_equal 1, out.scan('ood_sidebar_prepare').size, n
    end
  end

  def test_round_trip_changes_nothing_else
    NAMES.each { |n| assert_equal fixture(n), strip(DL.transform(fixture(n))), n }
  end

  def test_inline_region_kept_in_else
    src = fixture('v4.2.6')
    orig = src[/<header>.*<\/header>/m]
    assert_equal orig, else_branch(DL.transform(src))
    assert_equal :inline, DL.kind_of(src)
  end

  def test_partial_region
    %w[master pr5480].each do |n|
      assert_match(/\A<%= render "layouts\/header" %>\z/, else_branch(DL.transform(fixture(n))), n)
      assert_equal :partial, DL.kind_of(fixture(n))
    end
  end

  def test_partial_spellings
    ["<%= render 'layouts/header' %>", '<%= render partial: "layouts/header" %>', "<%= render(partial: '/layouts/header') %>"].each do |tag|
      assert_equal tag, else_branch(DL.transform("#{H}<html><body>\n#{tag}\n<p>x</p></body></html>")), tag
    end
  end

  # The prelude must not share a line with the host's first tag (an ERB comment).
  def test_prelude_is_on_its_own_line
    NAMES.each { |n| assert_equal DL::PRELUDE + fixture(n).lines.first, DL.transform(fixture(n)).lines.first(2).join, n }
    assert DL::PRELUDE.end_with?("\n")
  end

  def test_derived_erb_compiles
    require 'erb'
    NAMES.each do |n|
      ruby = ERB.new(DL.transform(fixture(n)).gsub(/<%=\s*return .*?%>/, ''), trim_mode: '-').src
      RubyVM::InstructionSequence.compile("def __check(local_assigns)\n#{ruby}\nend")
    end
  end

  def test_no_header_raises
    assert_raises(DL::Unrecognised) { DL.transform("#{H}<html><body><p>x</p></body></html>") }
  end

  def test_two_headers_raises
    assert_raises(DL::Unrecognised) { DL.transform("#{H}<body><header>a</header><header>b</header></body>") }
  end

  H = '<% custom_css_paths %><% custom_javascript_paths %>'

  def test_header_and_partial_together_raise
    assert_raises(DL::Unrecognised) { DL.transform(%(#{H}<body><header>a</header><%= render "layouts/header" %></body>)) }
  end

  # A tag mentioned in a comment or a script, beside a real one with attributes,
  # must not be mistaken for the real one.
  def test_tags_in_comments_and_scripts_raise
    [
      %(#{H}<body><!-- stock <header> replaced --><header class="site">a</header></body>),
      %(#{H}<!-- <body> --><body class="x"><header>a</header></body>),
      %(#{H}<body><script>var h = "<header>";</script><header>a</header></body>),
      %(#{H}<body><HEADER>a</HEADER><header>b</header></body>),
      %(#{H}<body><header>a</header></header></body>)
    ].each { |src| assert_raises(DL::Unrecognised, src) { DL.transform(src) } }
  end

  def test_layout_without_asset_helpers_raises
    assert_raises(DL::Unrecognised) { DL.transform('<body><header>a</header></body>') }
    assert_raises(DL::Unrecognised) { DL.transform('<% custom_css_paths %><body><header>a</header></body>') }
  end

  def test_crlf_and_bom_survive
    src = "\uFEFF#{H}\r\n<body>\r\n<header>\r\na\r\n</header>\r\n</body>\r\n"
    assert_equal "<header>\r\na\r\n</header>", else_branch(DL.transform(src))
  end

  def test_close_before_open_raises
    assert_raises(DL::Unrecognised) { DL.transform("#{H}<body></header><header></body>") }
  end

  def test_no_body_raises
    assert_raises(DL::Unrecognised) { DL.transform("#{H}<header>a</header>") }
  end

  def test_body_with_attributes_raises
    assert_raises(DL::Unrecognised) { DL.transform(%(#{H}<body class="x"><header>a</header></body>)) }
  end

  def test_nil_raises
    assert_raises(DL::Unrecognised) { DL.transform(nil) }
  end

  def test_backslashes_survive
    header = '<header>\\1 \\& \\0 \\\\ </header>'
    assert_equal header, else_branch(DL.transform("#{H}<body>#{header}</body>"))
  end
end
