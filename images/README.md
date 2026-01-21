# Event Images Directory

This folder stores uploaded event images.

## File Naming Convention
- Files are automatically named with unique IDs: `event_[unique_id].[extension]`
- Example: `event_678a1b2c3d4e5f.jpg`

## Supported Formats
- JPEG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif)
- WebP (.webp)

## File Size Limit
- Maximum: 5MB per image

## Security
- Only authenticated users can upload images
- File type validation is performed server-side
- Unique filenames prevent overwrites

## Usage
Images are referenced in the database using relative paths:
```
images/event_678a1b2c3d4e5f.jpg
```

## Cleanup
Periodically review and remove unused images to save storage space.
