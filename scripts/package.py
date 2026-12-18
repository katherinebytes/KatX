from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

project = Path(__file__).resolve().parents[1]
extension = project / 'extension'
output = project / 'KatX.zip'
with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
    for path in sorted(extension.rglob('*')):
        relative = path.relative_to(extension)
        if path.is_file() and not any(part.startswith('.') for part in relative.parts):
            archive.write(path, relative)
print(output)
