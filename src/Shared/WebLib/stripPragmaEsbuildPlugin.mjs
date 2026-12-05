/* stripPragmaEsbuildPlugin.js - esbuild plugin to strip pragmas */

/* esbuild plugin that strips code block from between requireJS
   includeStart/excludeStart pragma style comments using the requireJS
   optimizer syntax. This is a port of the strip-pragma-loader for
   webpack: https://github.com/CesiumGS/strip-pragma-loader/
*/

/* eslint-disable jsdoc/require-jsdoc */
/* eslint-disable no-useless-escape */

import * as fs from "fs/promises";

function escapeCharacters(token) {
    return token.replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, "\\$&");
}

function constructRegex(pragma, exclusive) {
    var prefix = exclusive ? "exclude" : "include";
    pragma = escapeCharacters(pragma);

    var s = "[\\t ]*\\/\\/>>\\s?" +
        prefix +
        "Start\\s?\\(\\s?([\"'])" +
        pragma +
        "\\1\\s?,\\s?pragmas\\." +
        pragma +
        "\\s?\\)\\s?;?" +

        // multiline code block
        "[\\s\\S]*?" +

        // end comment
        "[\\t ]*\\/\\/>>\\s?" +
        prefix +
        "End\\s?\\(\\s?([\"'])" +
        pragma +
        "\\2\\s?\\)\\s?;?\\s?[\\t ]*\\n?";

    return new RegExp(s, "gm");
}

/**
 * Strips pragmas in a single source file
 * @param {string} source source file as string
 * @param {*} pragmas 
 * @returns {string} modified source file
 */
function stripPragmas(source, pragmas) {

    for (const key of Object.keys(pragmas)) {
        source = source.replace(
            constructRegex(key, pragmas[key]), "");
    }

    return source;
}

/**
 * Plugin code for the strip pragma plugin
 * @param {object} options options for the plugin
 * @param {Object.<string, boolean>} options.pragmas pragma settings
 * @returns {object} plugin object
 */
export function stripPragmaPlugin(options = {}) {
    const pragmas = options.pragmas || {};
    const filter = /[\\/]node_modules[\\/]@cesium[\\/].*\.(?:m?[jt]sx?|cjs)$/;

    return {
        name: "strip-pragma",
        setup(build) {
            build.onLoad({ filter }, async(args) => {
                const source = await fs.readFile(args.path, "utf8");
                const stripped = stripPragmas(source, pragmas);
                return {
                    contents: stripped,
                    loader: loaderFor(args.path)
                };
            });
        },
    };
}

function loaderFor(file) {
    const ext = file.slice(file.lastIndexOf(".") + 1);
    return {
        js: "js",
        mjs: "js",
        cjs: "js",
        jsx: "jsx",
        ts: "ts",
        tsx: "tsx"
    }[ext] || "js";
}
