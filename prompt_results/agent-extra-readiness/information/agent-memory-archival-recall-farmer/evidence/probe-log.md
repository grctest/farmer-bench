# Fixed-seed probe log — agent-memory archival recall

```
seed=1; 1005 sequential overwrites of structured entry notes.n0:
  MEMORY_ARCHIVE_ENTRY_LIMIT = 1000
  archive.length = 1000, archiveOverflowCount = 4
  paginateMemoryArchive(memory,0,3,'notes','n0').items.length = 3, overflowCount = 4
parseMemoryPatch({patch:{notes:{a:{text:'b'}}}, section:'notes', value:'legacy'}) -> ok=false
parseMemoryPatch({section:'notes', value:'x'}) -> ok=true
clearScratchpad({scratchpad:'draft'}, {yearIndex:0, day:300}) -> scratchpad='', archivedAt.day=300
```
