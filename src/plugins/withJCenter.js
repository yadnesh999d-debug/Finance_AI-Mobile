const { withProjectBuildGradle } = require('@expo/config-plugins');

/**
 * Expo Config Plugin to add jcenter() repository to the project.
 * This is required for older libraries like react-native-get-sms-android
 * which haven't migrated to Maven Central yet.
 */
const withJCenter = (config) => {
    return withProjectBuildGradle(config, (config) => {
        if (config.modResults.language === 'groovy') {
            config.modResults.contents = addJCenterToBuildGradle(config.modResults.contents);
        } else {
            throw new Error('Project build.gradle is not in Groovy. This plugin only supports Groovy.');
        }
        return config;
    });
};

function addJCenterToBuildGradle(buildGradle) {
    // Check if JCenter URL is already there
    if (buildGradle.includes('https://jcenter.bintray.com')) {
        return buildGradle;
    }

    // Add JCenter via Maven URL to both buildscript and allprojects blocks
    return buildGradle.replace(
        /repositories\s*{/g,
        `repositories {
        maven { url "https://jcenter.bintray.com" } // Added by FinanceAI Config Plugin`
    );
}

module.exports = withJCenter;
