#include <mach-o/dyld.h>
#include <sys/param.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <libgen.h>

int main(int argc, char **argv) {
    char exe[MAXPATHLEN], root[MAXPATHLEN], profile[MAXPATHLEN];
    uint32_t length = sizeof exe;
    if (_NSGetExecutablePath(exe, &length) || !realpath(exe, root)) return 1;
    char *resources = NULL, *renderer = NULL, *editor = NULL;
    if (asprintf(&resources, "%s/../Resources", dirname(root)) < 0 ||
        asprintf(&renderer, "%s/mathjax/renderer", resources) < 0 ||
        asprintf(&editor, "%s/zed", resources) < 0) return 1;
    if (setenv("SUZURI_MATH_RENDERER", renderer, 1) ||
        setenv("ZED_UPDATE_EXPLANATION", "Install updates from Suzuri MathJax.", 1)) return 1;
    char **args = calloc(argc + 3, sizeof *args);
    if (!args || !getenv("HOME")) return 1;
    if (snprintf(profile, sizeof profile, "%s/Library/Application Support/Suzuri MathJax", getenv("HOME")) >= sizeof profile) return 1;
    args[0] = editor;
    args[1] = "--user-data-dir";
    args[2] = getenv("SUZURI_MATH_PROFILE") ?: profile;
    for (int i = 1; i < argc; i++) args[i+2] = argv[i];
    execv(editor, args);
    perror("launch Suzuri");
    return 1;
}
