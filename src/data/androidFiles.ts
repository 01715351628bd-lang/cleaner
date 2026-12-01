export interface AndroidProjectFile {
  path: string;
  name: string;
  category: 'Gradle' | 'Manifest & Res' | 'Data & Room' | 'Domain Engines' | 'Compose UI' | 'Tests & Docs';
  language: 'kotlin' | 'xml' | 'toml' | 'markdown' | 'proguard';
  content: string;
}

const rawAndroidModules = import.meta.glob(
  [
    '/android/**/*.kt',
    '/android/**/*.kts',
    '/android/**/*.xml',
    '/android/**/*.toml',
    '/android/**/*.properties',
    '/android/**/*.pro',
    '/android/**/*.md',
    '/android/**/*.example',
    '/android/.github/**/*.yml'
  ],
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
) as Record<string, string>;

function classifyFile(path: string): Pick<AndroidProjectFile, 'category' | 'language'> {
  const lower = path.toLowerCase();
  const language: AndroidProjectFile['language'] =
    lower.endsWith('.kt') || lower.endsWith('.kts')
      ? 'kotlin'
      : lower.endsWith('.xml')
        ? 'xml'
        : lower.endsWith('.toml')
          ? 'toml'
          : lower.endsWith('.md')
            ? 'markdown'
            : 'proguard';

  if (lower.includes('gradle') || lower.endsWith('.pro') || lower.endsWith('.yml') || lower.endsWith('.example')) {
    return { category: 'Gradle', language };
  }
  if (lower.includes('androidmanifest.xml') || lower.includes('/res/')) {
    return { category: 'Manifest & Res', language };
  }
  if (lower.includes('/data/')) {
    return { category: 'Data & Room', language };
  }
  if (lower.includes('/domain/')) {
    return { category: 'Domain Engines', language };
  }
  if (lower.includes('/test/') || lower.includes('/androidtest/') || lower.endsWith('readme.md')) {
    return { category: 'Tests & Docs', language };
  }
  return { category: 'Compose UI', language };
}

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = Object.entries(rawAndroidModules)
  .filter(([fullPath]) => !fullPath.includes('/build/') && !fullPath.includes('/.gradle/'))
  .map(([fullPath, content]) => {
    const cleanPath = fullPath.replace(/^\/android\//, '');
    const name = cleanPath.split('/').pop() || cleanPath;
    const { category, language } = classifyFile(cleanPath);
    return {
      path: cleanPath,
      name,
      category,
      language,
      content
    };
  })
  .sort((a, b) => a.path.localeCompare(b.path));
