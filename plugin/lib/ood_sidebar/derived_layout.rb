# frozen_string_literal: true

module OodSidebar
  # Builds a variant of the host's own layouts/application in which the header
  # is replaced by the sidebar shell when one was rendered for the request, and
  # is the host's original header otherwise. Nothing of the host's is copied:
  # the variant is derived at start-up from whatever layout is installed.
  module DerivedLayout
    class Unrecognised < StandardError; end

    # On a line of its own: the host layout starts with ERB comment tags, and code
    # sharing a line with one of those would be commented out.
    PRELUDE = "<%- ood_sidebar_prepare -%>\n"
    BODY = '<body>'
    BODY_NEW = '<body<%= ood_sidebar_body_attrs %>>'
    HEADER_OPEN = '<header>'
    HEADER_CLOSE = '</header>'
    ASSET_HELPERS = %w[custom_css_paths custom_javascript_paths].freeze
    HEADER_PARTIAL = %r{<%=\s*render\s*\(?\s*(?:partial:\s*)?["']/?layouts/header["']\s*\)?\s*%>}

    class << self
      attr_reader :current, :kind

      # @param source [String] ERB source of the host layout
      # @return [String] ERB source of the derived layout
      # @raise [Unrecognised] when the host layout is not one we know how to change
      def transform(source)
        src = source.to_s.dup
        # Count every spelling of the tag, wherever it appears (a comment, a
        # script string, a tag with attributes). Anything but one plain tag is
        # a layout this transform does not understand.
        bodies = src.scan(/<body\b/i).size
        raise Unrecognised, "expected one #{BODY} tag, found #{bodies}" unless bodies == 1 && src.scan(BODY).size == 1

        ASSET_HELPERS.each do |helper|
          raise Unrecognised, "the layout does not call #{helper}, so the sidebar's files could not be loaded" unless src.match?(/<%=?[^%]*\b#{helper}\b/)
        end

        region = header_region(src)
        src = src.sub(region) { "<% if ood_sidebar_shell_html %><%= ood_sidebar_shell_html %><% else %>#{region}<% end %>" }
        src = src.sub(BODY) { BODY_NEW }
        PRELUDE + src
      end

      # :inline when the header is written in the layout (4.2), :partial when the
      # layout renders layouts/header (4.3 and later).
      def kind_of(source)
        inline?(source) ? :inline : :partial
      end

      # Rails-side: find the host layout through the given view paths (so a site's
      # own override is honoured) and compile the derived one.
      def build!(view_paths)
        lookup = ActionView::LookupContext.new(view_paths, { formats: [:html] }, ['layouts'])
        host = lookup.find_template('application', ['layouts'], false, [], {})
        derived = transform(host.source)
        template = ActionView::Template.new(
          derived, "ood-sidebar layout derived from #{host.identifier}", host.handler,
          locals: [], format: :html, virtual_path: 'layouts/application'
        )
        check_syntax!(template, derived)
        @kind = kind_of(host.source)
        @current = template
      end

      # Compile the derived layout's Ruby now, so a layout this transform has
      # broken is found at start-up and not on a user's page.
      def check_syntax!(template, source)
        ruby = template.handler.call(template, source)
        RubyVM::InstructionSequence.compile("def __ood_sidebar_check(local_assigns, output_buffer)\n#{ruby}\nend")
      rescue SyntaxError => e
        raise Unrecognised, "derived layout does not compile: #{e.message.to_s.lines.first.to_s.strip}"
      end

      def reset!
        @current = nil
        @kind = nil
      end

      private

      def inline?(src)
        src.scan(/<header\b/i).size == 1 && src.scan(%r{</header\b}i).size == 1 &&
          src.scan(HEADER_OPEN).size == 1 && src.scan(HEADER_CLOSE).size == 1 &&
          src.index(HEADER_OPEN) < src.index(HEADER_CLOSE) && src.scan(HEADER_PARTIAL).empty?
      end

      def header_region(src)
        return src[src.index(HEADER_OPEN)...(src.index(HEADER_CLOSE) + HEADER_CLOSE.length)] if inline?(src)

        opens = src.scan(/<header\b/i).size
        closes = src.scan(%r{</header\b}i).size
        partials = src.scan(HEADER_PARTIAL)
        if opens.zero? && closes.zero? && partials.size == 1
          return src[HEADER_PARTIAL]
        end

        raise Unrecognised,
              "no single header found (#{opens} #{HEADER_OPEN}, #{closes} #{HEADER_CLOSE}, " \
              "#{partials.size} render of layouts/header)"
      end
    end
  end
end
