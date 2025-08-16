module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        "babel-preset-expo",
        {
          native: {
            disableImportExportTransform: false,
          },
          web: {
            disableImportExportTransform: false,
          },
        },
      ],
    ],
    plugins: [
      // Explicitly disable reanimated plugin to avoid worklets dependency issues
    ],
  };
};
