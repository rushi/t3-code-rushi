# T3 names a section of its Chinese docs as「按钮」, in comments and specs. Ours are English: the names their headings have here.
# import-t3.sh runs this over what it brings in. A name that isn't listed stops it: add it and its heading.
use strict; use warnings; use utf8; use open qw(:std :encoding(UTF-8));
my %name = (
  "规则" => "Rules", "设计原则" => "Design principles", "对齐" => "Alignment", "圆角" => "Radii", "组件" => "Components", "按钮" => "Buttons",
  "菜单行" => "Menu row", "程序标志" => "Program marks", "有意不同" => "Differs on purpose", "做不到" => "Not possible", "对话框" => "Dialogs",
  "壁纸草稿" => "Wallpaper drafts", "主题导出" => "Theme export", "共享状态的键名" => "Shared state keys", "读写" => "Reading and writing",
  "壁纸转换" => "Wallpaper conversion",
);
sub english {
  my ($before, $section, $after) = @_;
  my $to = $name{$section} // $section;
  die "$ARGV:$.: no English name for the section $section\n" if $to =~ /\p{Han}/;
  return $before . ($before =~ /[^\s(]/ ? " " : "") . "\"$to\"" . ($after =~ /\w/ ? " " : "") . $after;
}
while (<>) {
  s/(.?)「([^」]*)」(.?)/english($1, $2, $3)/ge;
  print;
}
