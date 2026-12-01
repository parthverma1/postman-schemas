// Explicit .ts extensions: Node's type stripping loads this file through the generator and requires them.
import { viewerPage } from './legacy-urls.ts';
import { SCHEMA_BASE_URL } from '../src/lib/site.ts';

/** Vendored because the package is restricted and CI can't install it. */
export const FS_PACKAGE = { name: '@postman/v3.schemas', dir: 'vendor/@postman/v3.schemas' } as const;

export const FS_VERSION = 'v3.0.0';

const DRAFT_07 = 'http://json-schema.org/draft-07/schema#';

interface FsKindSpec {
  /** A yaml-language-server `yaml.schemas` glob, following v3-sdk packages/serialize/src/filePath.ts. */
  glob: string;
  packageFile: string;
}

export const FS_KINDS = {
  definition: {
    glob: '**/.resources/definition.{yaml,yml}',
    packageFile: 'schemas/definition.json',
  },
  request: {
    glob: '**/*.request.{yaml,yml}',
    packageFile: 'schemas/generic-request.json',
  },
  example: {
    glob: '**/.resources/*.resources/examples/*.example.{yaml,yml}',
    packageFile: 'schemas/generic-example.json',
  },
  message: {
    glob: '**/.resources/*.resources/messages/*.message.{yaml,yml}',
    packageFile: 'schemas/generic-message.json',
  },
} as const satisfies Record<string, FsKindSpec>;

export type FsKind = keyof typeof FS_KINDS;

export const FS_SOURCE_FILES: readonly string[] = Object.values(FS_KINDS).map((k) => k.packageFile);

export const fsSchemaPath = (kind: FsKind): string => `${viewerPage(FS_VERSION)}/fs/${kind}.json`;

type JsonObject = Record<string, unknown>;

export interface FsSchemaFile {
  kind: FsKind;
  path: string;
  content: string;
}

function asDraft07Object(file: string, json: unknown): JsonObject {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new Error(`${file}: expected a JSON object, got ${json === null ? 'null' : Array.isArray(json) ? 'array' : typeof json}`);
  }
  const obj = json as JsonObject;
  const schema = obj.$schema;
  if (schema !== DRAFT_07) {
    throw new Error(`${file}: expected draft-07 $schema, got ${schema ?? 'none'}`);
  }
  return obj;
}

export function fsSchemas(read: (packageFile: string) => unknown): FsSchemaFile[] {
  return (Object.entries(FS_KINDS) as [FsKind, FsKindSpec][]).map(([kind, spec]) => {
    const { $schema, ...rest } = asDraft07Object(spec.packageFile, read(spec.packageFile));
    const path = fsSchemaPath(kind);
    const schema = {
      $schema,
      $id: `${SCHEMA_BASE_URL}${path}`,
      title: `Postman Collection ${FS_VERSION} ${kind} file`,
      description: `Postman Collection ${FS_VERSION} filesystem format: files matching ${spec.glob}.`,
      ...rest,
    };
    return { kind, path, content: JSON.stringify(schema, null, 2) + '\n' };
  });
}
