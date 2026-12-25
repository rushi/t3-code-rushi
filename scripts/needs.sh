# Sourced: which files of a folder's own a set of files needs, by import or require.

# needs FILE...: the names after ./, one per line.
needs() {
  sed -nE 's/.*(from|import|require\() *["'\'']\.\/([^"'\'']+)["'\''].*/\2/p' "$@" | sort -u
}
