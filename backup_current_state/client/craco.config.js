const path = require('path');

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      // Find the CSS rule
      const cssRule = webpackConfig.module.rules.find(
        (rule) => rule.test && rule.test.toString().includes('css')
      );

      if (cssRule) {
        // Update the CSS rule to include Leaflet CSS
        cssRule.include = [
          path.resolve(__dirname, 'src'),
          path.resolve(__dirname, 'node_modules/leaflet/dist')
        ];
      }

      return webpackConfig;
    },
  },
}; 