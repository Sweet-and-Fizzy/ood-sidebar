# frozen_string_literal: true

module OodSidebar
  # The accent colour carries white text and is also the colour of links on the
  # page background, so a site's brand colour is used only when it meets WCAG
  # AA (4.5:1) against both. Otherwise the stylesheet's default stands.
  module Accent
    HEX = /\A#(\h{3}|\h{6})\z/
    MIN_CONTRAST = 4.5
    # The darkest background links sit on in the light theme, so the strictest test.
    GROUND = 'e9edf1'

    def self.for(colour)
      hex = colour.to_s.strip[HEX, 1]
      return nil if hex.nil?

      hex = hex.chars.map { |c| c * 2 }.join if hex.length == 3
      hex = hex.downcase
      contrast(hex, GROUND) >= MIN_CONTRAST ? "##{hex}" : nil
    end

    # Contrast of a colour against a lighter one.
    def self.contrast(hex, lighter)
      (luminance(lighter) + 0.05) / (luminance(hex) + 0.05)
    end

    def self.luminance(hex)
      r, g, b = hex.scan(/../).map do |pair|
        c = pair.to_i(16) / 255.0
        c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055)**2.4
      end
      (0.2126 * r) + (0.7152 * g) + (0.0722 * b)
    end
  end
end
