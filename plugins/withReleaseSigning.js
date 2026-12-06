const { withAppBuildGradle } = require('@expo/config-plugins');

function findBlockEnd(source, openingBraceIndex) {
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (let i = openingBraceIndex; i < source.length; i++) {
    const char = source[i];

    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === '{') depth++;
    if (char === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }

  throw new Error('[withReleaseSigning] Chaves desbalanceadas no build.gradle');
}

function replaceReleaseSigningConfig(source) {
  const buildTypesMatch = source.match(/\bbuildTypes\s*\{/);
  if (!buildTypesMatch) {
    throw new Error('[withReleaseSigning] Bloco buildTypes não encontrado');
  }

  const buildTypesOpen = source.indexOf('{', buildTypesMatch.index);
  const buildTypesEnd = findBlockEnd(source, buildTypesOpen);
  const buildTypesBlock = source.slice(buildTypesOpen + 1, buildTypesEnd);
  const releaseMatch = buildTypesBlock.match(/\brelease\s*\{/);

  if (!releaseMatch) {
    throw new Error('[withReleaseSigning] buildTypes.release não encontrado');
  }

  const releaseOpen = buildTypesOpen + 1 + releaseMatch.index + releaseMatch[0].lastIndexOf('{');
  const releaseEnd = findBlockEnd(source, releaseOpen);
  const releaseBlock = source.slice(releaseOpen + 1, releaseEnd);

  if (/signingConfig\s+signingConfigs\.release\b/.test(releaseBlock)) {
    return source;
  }

  const updatedReleaseBlock = releaseBlock.replace(
    /signingConfig\s+signingConfigs\.debug\b/,
    'signingConfig signingConfigs.release'
  );

  if (updatedReleaseBlock === releaseBlock) {
    throw new Error('[withReleaseSigning] Não encontrei assinatura debug dentro de buildTypes.release');
  }

  return source.slice(0, releaseOpen + 1) + updatedReleaseBlock + source.slice(releaseEnd);
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;

    const signingConfigsMatch = contents.match(/\bsigningConfigs\s*\{/);
    if (!signingConfigsMatch) {
      throw new Error('[withReleaseSigning] Bloco signingConfigs não encontrado');
    }

    const signingConfigsOpen = contents.indexOf('{', signingConfigsMatch.index);
    const signingConfigsEnd = findBlockEnd(contents, signingConfigsOpen);
    const signingConfigsBlock = contents.slice(signingConfigsOpen + 1, signingConfigsEnd);

    if (!/\brelease\s*\{/.test(signingConfigsBlock)) {
      const releaseConfig = `
        release {
            def credsFile = rootProject.file('../credentials.json')
            if (!credsFile.exists()) {
                throw new GradleException("credentials.json não encontrado")
            }
            def creds = new groovy.json.JsonSlurper().parse(credsFile)
            def ks = creds.android.keystore
            def ksFile = new File(rootProject.projectDir.parentFile, ks.keystorePath)
            storeFile ksFile
            storePassword ks.keystorePassword
            keyAlias ks.keyAlias
            keyPassword ks.keyPassword ?: ks.keystorePassword
        }
`;
      contents =
        contents.slice(0, signingConfigsEnd) +
        releaseConfig +
        contents.slice(signingConfigsEnd);
    }

    contents = replaceReleaseSigningConfig(contents);
    mod.modResults.contents = contents;
    return mod;
  });
};