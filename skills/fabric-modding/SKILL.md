---
name: fabric-modding
description: Exact versions and checked code patterns for Minecraft Fabric mods on Minecraft 26.x (Mojang names, no mappings): Gradle/Loom setup, registering items, blocks, block items, food, creative tabs, colour variants, data generation (models, recipes, loot, tags, translations), running the game and inspecting Minecraft's classes. Use when writing or changing a Fabric mod, adding an item, block, entity or recipe to Minecraft, or when Gradle, Loom or Fabric API code fails to compile. Do not use for Forge, NeoForge, Bukkit/Paper plugins or Bedrock add-ons.
---

# Fabric modding (Minecraft 26.x)

AI models mix up Minecraft versions: most Fabric code online is for 1.20/1.21 with Yarn names (`Identifier` from Yarn, `Registries.ITEM` from `net.minecraft.registry`, `FabricItemSettings`…). **None of that compiles on 26.x.** Everything below was checked against the real 26.3 classes on 2026-12-08 (Puffcap mod). When something isn't here, check it the same way (see "Check, don't guess") and add it to this file.

## Versions (Minecraft 26.3)

| Thing | Version | Where to check a newer one |
|---|---|---|
| Minecraft | 26.3 | `https://meta.fabricmc.net/v2/versions/game` (stable ones) |
| Fabric Loader | 0.20.1 | `https://meta.fabricmc.net/v2/versions/loader` |
| Fabric API | 0.169.0+26.3 | `https://api.modrinth.com/v2/project/fabric-api/version?game_versions=["26.3"]` |
| Fabric Loom (Gradle plugin `net.fabricmc.fabric-loom`) | 1.19-SNAPSHOT (resolves to 1.19.7) | branch `26.3` of `FabricMC/fabric-example-mod` |
| Gradle | 9.8.2 (from the example mod's wrapper) | same |
| Java | 25 (`options.release = 25`) | same |

Change these together, never one alone. Start a new mod by cloning `FabricMC/fabric-example-mod` at the branch named after the Minecraft version (`git clone --depth 1 -b 26.3 …`) and copying its `gradle/`, `gradlew*`, `.gitignore`, `.gitattributes`, `build.gradle`, `settings.gradle` and `.github/workflows/build.yml`.

## What changed since 1.21 (the traps)

- **No mappings.** Minecraft 26.x ships unobfuscated with Mojang's names. `build.gradle` has only `minecraft "com.mojang:minecraft:${minecraft_version}"`; no `mappings` line, no Yarn.
- `Identifier.fromNamespaceAndPath(modId, path)` (Mojang renamed `ResourceLocation` to `Identifier`). `Identifier.withDefaultNamespace("item/bowl")` for vanilla ones.
- Registries: `net.minecraft.core.registries.BuiltInRegistries.ITEM` (the registry), `net.minecraft.core.registries.Registries.ITEM` (its key, for `ResourceKey.create`), `net.minecraft.core.Registry.register(...)`.
- **Every item and block needs its id set before it's built**: `properties.setId(key)`. Forgetting it crashes at startup.
- `Item.Properties` (not Settings), `BlockBehaviour.Properties.of()` (not `AbstractBlock.Settings`).
- Creative tabs: `net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab.builder()` and `CreativeModeTabEvents`.
- Data generation lives in the **client** source set (model classes are client-only) but its entrypoint is declared in the main `fabric.mod.json`.

## Project layout

```
build.gradle            loom { splitEnvironmentSourceSets(); mods { "<modid>" { sourceSet sourceSets.main; sourceSet sourceSets.client } } }
                        fabricApi { configureDataGeneration() { client = true } }
gradle.properties       minecraft_version, loader_version, loom_version, fabric_api_version, mod_version, maven_group
src/main/java           common code: registration, blocks, items, entities
src/client/java         rendering, client init, data generation providers
src/main/resources      fabric.mod.json, assets/<modid>/textures/{item,block}/*.png, assets/<modid>/icon.png
src/main/generated      written by runDatagen; commit it, but ignore src/main/generated/.cache/
```

`fabric.mod.json` entrypoints: `"main"` (ModInitializer), `"client"` (ClientModInitializer), `"fabric-datagen"` (DataGeneratorEntrypoint). Depends: `"minecraft": "~26.3"`, `"java": ">=25"`, `"fabricloader": ">=0.20.1"`, `"fabric-api": "*"`.

## Registering things

Main class:

```java
public class MyMod implements ModInitializer {
	public static final String MOD_ID = "mymod";
	@Override public void onInitialize() {
		ModBlocks.initialize();   // blocks first: their block items must exist before a creative tab lists them
		ModItems.initialize();
		ModCreativeTab.initialize();
	}
	public static Identifier id(String path) { return Identifier.fromNamespaceAndPath(MOD_ID, path); }
}
```

`initialize()` methods are empty: calling them loads the class, which runs its static fields, which register everything.

**Item:**
```java
ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, MyMod.id(name));
Item item = Registry.register(BuiltInRegistries.ITEM, key, new Item(new Item.Properties().setId(key)));
```

**Block + its block item:**
```java
ResourceKey<Block> blockKey = ResourceKey.create(Registries.BLOCK, MyMod.id(name));
ResourceKey<Item> itemKey = ResourceKey.create(Registries.ITEM, MyMod.id(name));
Block block = Registry.register(BuiltInRegistries.BLOCK, blockKey, factory.apply(properties.setId(blockKey)));
Registry.register(BuiltInRegistries.ITEM, itemKey,
		new BlockItem(block, new Item.Properties().useBlockDescriptionPrefix().setId(itemKey)));
```
`useBlockDescriptionPrefix()` makes the item use the block's translation. Useful block properties: `.strength(0.2F)`, `.sound(SoundType.WOOL | GLASS | MOSS_CARPET | LANTERN)`, `.lightLevel(state -> 15)`, `.mapColor(MapColor.X)` or `colour.getMapColor()`, `.noCollision()`, `.instabreak()`, `.ignitedByLava()`. Vanilla block classes work as factories: `Block::new`, `CarpetBlock::new`, `RotatedPillarBlock::new`.

**Food that gives an effect and returns a bowl:**
```java
FoodProperties food = new FoodProperties.Builder().nutrition(6).saturationModifier(0.6F).build();
Consumable effect = Consumables.defaultFood()
		.onConsume(new ApplyStatusEffectsConsumeEffect(new MobEffectInstance(MobEffects.NIGHT_VISION, 30 * 20), 1.0F))
		.build();
new Item.Properties().stacksTo(1).food(food, effect).usingConvertsTo(Items.BOWL)
```

**Creative tab:**
```java
ResourceKey<CreativeModeTab> KEY = ResourceKey.create(BuiltInRegistries.CREATIVE_MODE_TAB.key(), MyMod.id("main"));
CreativeModeTab TAB = FabricCreativeModeTab.builder()
		.icon(() -> new ItemStack(ModItems.X))
		.title(Component.translatable("itemGroup.mymod"))
		.displayItems((params, output) -> output.accept(ModItems.X))
		.build();
// in initialize(): Registry.register(BuiltInRegistries.CREATIVE_MODE_TAB, KEY, TAB);
```

**Colour variants (one per dye):** loop over `net.minecraft.world.item.DyeColor.values()` (16, white → pink, `getName()` gives `light_blue`…) and keep the results in an `EnumMap<DyeColor, Block>` wrapped in `Collections.unmodifiableMap`. Name them `<colour>_<thing>` like vanilla (`red_wool`).

## Data generation

`./gradlew runDatagen` writes JSON to `src/main/generated`. Providers (all in `src/client/java`), added in the entrypoint with `pack.addProvider(X::new)`:

| Provider (extends) | Writes | Key calls |
|---|---|---|
| `FabricModelProvider` | blockstates, block and item models | `blocks.createTrivialCube(block)`; `blocks.createTrivialBlock(carpet, TexturedModel.CARPET)`; `items.generateFlatItem(item, ModelTemplates.FLAT_ITEM)` |
| `FabricRecipeProvider` | recipes + recipe-book advancements | override `createRecipeProvider(...)`, return `new RecipeProvider(recipeContext, advancementContext) { public void buildRecipes() { … } }`; `shaped(category, result, count).pattern("ss").define('s', item).unlockedBy(getHasName(item), has(item)).save(output)`; `shapeless(...).requires(item).requires(tag(SOME_TAG))`; give a second recipe for the same result a name: `.save(output, "x_from_y")` |
| `FabricBlockLootSubProvider` | block loot tables | `dropSelf(block)`, `dropWhenSilkTouch(block)` |
| `FabricTagsProvider.ItemTagsProvider` | item tags | `builder(TAG).add(BuiltInRegistries.ITEM.getResourceKey(item).orElseThrow())` |
| `FabricLanguageProvider` | `lang/<code>.json` | constructor `super(output, "en_us", registries)`; `names.add(item, "Name")`, `names.add("itemGroup.mymod", "My Mod")`. One subclass per language (`fr_fr`…) |

A tag key: `TagKey.create(Registries.ITEM, MyMod.id("spore_caps"))`, defined in main code so recipes and game code can share it.

**An item drawn over a vanilla texture** (e.g. a stew on vanilla's bowl, without copying Mojang's art):
```java
Material bowl = new Material(Identifier.withDefaultNamespace("item/bowl"));   // net.minecraft.client.resources.model.sprite.Material
Identifier model = ModelTemplates.TWO_LAYERED_ITEM.create(item,
		TextureMapping.layered(bowl, TextureMapping.getItemTexture(item)), items.modelOutput);
items.itemModelOutput.accept(item, ItemModelUtils.plainModel(model));
```

Delete `src/main/generated` before re-running when you remove or rename things, or the old files stay.

## Running and building

| Command | Does |
|---|---|
| `./gradlew compileClientJava` | Fast check that main + client code compiles |
| `./gradlew runDatagen` | Regenerates `src/main/generated` |
| `./gradlew runClient` | Starts the game with the mod (dev account, offline). Log: watch for `<mod> loaded`, `ERROR`, `Missing`, `Crash` |
| `./gradlew build` | Builds `build/libs/<name>-<version>.jar` (and runs game tests once they exist) |

The first Gradle run downloads Minecraft into `~/.gradle/caches/fabric-loom/<version>/`. Stopping a background `runClient` task doesn't close the game window on Windows: stop the `java` process whose command line contains the project folder and `KnotClient`.

Harmless log warnings in dev: `Class path entries reference missing files: …build\resources\client` (no client resources yet) and graphics-driver feature warnings.

## Check, don't guess

1. **Reference code on the same version:** `git clone --depth 1 https://github.com/FabricMC/fabric-docs`, then read `reference/latest/` (its `build.gradle` says which Minecraft version; on 2026-12-08 it was 26.3). It has working examples of items, blocks, entities with models and animations, datagen, game tests and more.
2. **Minecraft's real classes:** `javap -cp ~/.gradle/caches/fabric-loom/26.3/minecraft-client.jar net.minecraft.world.level.block.CarpetBlock` lists constructors and methods. Some datagen helpers look missing in that jar because Fabric makes them public at compile time; trust the reference mod for those.
3. **Vanilla assets** (textures, models, recipes) are in the same jar under `assets/minecraft/` and `data/minecraft/`: unzip one file to see how vanilla does something. Don't copy Mojang's textures into a mod; reference them (`minecraft:item/bowl`) instead.

Then compile. If it compiles and `runClient` logs no errors, add what you learned here.

## Entities (a mob)

Checked on the Puffcap mod (26.3). Main source set:

```java
public static final ResourceKey<EntityType<?>> KEY = ResourceKey.create(Registries.ENTITY_TYPE, id("puffcap"));
public static final EntityType<PuffcapEntity> PUFFCAP = Registry.register(BuiltInRegistries.ENTITY_TYPE, KEY,
        EntityType.Builder.<PuffcapEntity>of(PuffcapEntity::new, MobCategory.CREATURE)
                .sized(0.6F, 0.75F).eyeHeight(0.45F).build(KEY));   // build() takes the key, not a string

// in initialize():
FabricDefaultAttributeRegistry.register(PUFFCAP, PuffcapEntity.createAttributes());   // Mob.createMobAttributes().add(Attributes.MAX_HEALTH, 8)...
SpawnPlacements.register(PUFFCAP, SpawnPlacementTypes.ON_GROUND, Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, Mob::checkMobSpawnRules);
BiomeModifications.addSpawn(BiomeSelectors.includeByKey(Biomes.DARK_FOREST), MobCategory.CREATURE, PUFFCAP, 10, 2, 4);
```

- **Spawn egg:** `new SpawnEggItem(props)` with `new Item.Properties().spawnEgg(PUFFCAP)`. Register the entity **before** the items (`ModEntities.initialize()` first). Add it to `CreativeModeTabs.SPAWN_EGGS` with `CreativeModeTabEvents.modifyOutputEvent`.
- **Entity class:** extend `PathfinderMob` (or `Animal` if it breeds). Goals in `registerGoals()`: `FloatGoal`, `PanicGoal(this, 1.8)`, `WaterAvoidingRandomStrollGoal`, `LookAtPlayerGoal`, `RandomLookAroundGoal`.
- **Variant synced to the client:** `EntityDataAccessor<Integer> COLOUR = SynchedEntityData.defineId(X.class, EntityDataSerializers.INT)`, `builder.define(COLOUR, ...)` in `defineSynchedData(SynchedEntityData.Builder)`.
- **Saved with the world:** NBT is gone from the API. Use `addAdditionalSaveData(ValueOutput out)` → `out.putInt("Colour", id)` and `readAdditionalSaveData(ValueInput in)` → `in.getIntOr("Colour", default)`.
- **Random variant at spawn:** override `finalizeSpawn(ServerLevelAccessor, DifficultyInstance, EntitySpawnReason, SpawnGroupData)`.
- **Hurt reaction (server):** override `hurtServer(ServerLevel, DamageSource, float)`; `level.sendParticles(new DustParticleOptions(rgbInt, scale), ...)`. To trigger a client animation, `level.broadcastEntityEvent(this, (byte) 60)` and catch it in `handleEntityEvent(byte)` (pick an id vanilla doesn't use; call `super` otherwise).
- **Drops per variant:** override `dropFromLootTable(ServerLevel, DamageSource, boolean)` and call the 4-argument overload with your `ResourceKey<LootTable>`. Generate the tables with `FabricEntityLootSubProvider` → `add(type, key, table)`; `ContextIntProviders.between(1, 2)` for counts.

Client source set:

```java
ModelLayerRegistry.registerModelLayer(PuffcapModel.LAYER, PuffcapModel::createLayer);
EntityRenderers.register(ModEntities.PUFFCAP, PuffcapRenderer::new);
```

- **Render state:** renderers no longer see the entity while drawing. `class XRenderState extends LivingEntityRenderState` holds what the model needs (variant, animation values). The renderer `extends MobRenderer<XEntity, XRenderState, XModel>` and overrides `createRenderState()`, `extractRenderState(entity, state, partialTick)` (copy fields, call `super`) and `getTextureLocation(state)`.
- **Model:** `extends EntityModel<XRenderState>`, `static LayerDefinition createLayer()` built from `MeshDefinition` / `CubeListBuilder.create().texOffs(u, v).addBox(...)` / `PartPose.offset`, then `LayerDefinition.create(mesh, texW, texH)`. Animate in `setupAnim(state)`: call `super.setupAnim(state)` first (it resets poses), use `state.walkAnimationPos`, `state.walkAnimationSpeed`, `state.ageInTicks`; `ModelPart` has `xRot/yRot/zRot`, `y`, and `xScale/yScale/zScale` for squash.
- **Blockbench:** a "Modded Entity" project uses the same boxes; you can write the `.bbmodel` JSON yourself from the Java boxes so the user can open and edit it.

## Still to fill in

- Game tests: `fabricApi { configureTests { createSourceSet = true; modId = "<modid>-test"; eula = true } }`, `@GameTest` methods taking `GameTestHelper`, entrypoint `fabric-gametest` in `src/gametest/resources/fabric.mod.json`. `./gradlew build` runs server game tests.
- Publishing with Minotaur (Modrinth).
