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
- Renamed in 26.3: `PushReaction.DESTROY` is now `PushReaction.POPPED`; vanilla entity types moved from `EntityType.PIG` to `EntityTypes.PIG`.
- `javap` on the raw jar shows many datagen helpers as private (`BlockModelGenerators.plainVariant`, `createBooleanModelDispatch`, `blockStateOutput`, `modelOutput`). Fabric API's access wideners make them public at compile time: use them.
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

## Hand off: "Try it in game"

Every time you add or change something the player can see (item, block, mob, recipe, effect), end your reply with a short **Try it in game** list. Don't wait to be asked "where do I find it?":

1. How to start: `./gradlew runClient`, then *Singleplayer → Create New World*, Creative mode with cheats on (or the existing dev world).
2. Where it is: the creative tab name, and the exact command: `/give @s <modid>:<item> 16`, `/summon <modid>:<mob>`, `/locate biome minecraft:dark_forest` then `/tp` to the coordinates for natural spawns.
3. What to do: the recipe to craft (ingredients and shape), what to right-click, hit, throw or place.
4. What should happen: the result the player should see ("glows at light 15", "mobs within 8 blocks glow for 10 s"), so they can tell a bug from a feature.

## Textures: show them before the game

Before a new texture goes into the game, show it to the user:

1. Draw it (e.g. a Python + Pillow script in `tools/`, so all colour variants share one drawing).
2. Make a **preview sheet**: each new texture enlarged 8× (`Image.resize(..., Image.NEAREST)`), next to the closest vanilla texture, unzipped from the client jar (`assets/minecraft/textures/item/red_mushroom.png`…, only for comparison, never copied into the mod). Put all colour variants on the same sheet. Save it in the scratchpad and show it with the image reader.
3. Ask for a yes before running the game. A mod item must be **clearly different from vanilla at a glance** (shape, palette, details); "close to vanilla" means recognisably Minecraft-styled, not a recolour.

## Capturing a GIF and screenshots (for the README and store page)

Checked on Windows with the Puffcap mod (26.3).

1. **Open straight into a world at a fixed size**: temporarily add to `build.gradle`, then remove it once the capture is done:
   ```groovy
   loom { runs { client { programArgs "--quickPlaySingleplayer", "New World", "--width", "1280", "--height", "720" } } }
   ```
2. **Set up scenes with a datapack, not typed commands**: `run/saves/<world>/datapacks/capture/pack.mcmeta` and `data/cap/function/<scene>.mcfunction`. Take the `pack_format` from the client jar's `version.json` (`pack_version.data_major`, 121 on 26.3). Run with `/reload`, then `/function cap:<scene>`. Delete the datapack afterwards.
   - Build a flat stage at fixed coordinates far from water (`fill`), then `time set`, `weather clear`, `gamerule advance_time false`, `gamerule spawn_mobs false` (26.x renamed the gamerules to snake_case; the old `doDaylightCycle` names fail), and kill leftovers before each take (`kill @e[type=<modid>:<mob>]`, `kill @e[type=item]`).
   - `/tp` there first: commands on unloaded chunks fail silently.
   - Functions run with `/schedule` execute at the world spawn, so wrap distance selectors: `execute positioned <x> <y> <z> run kill @e[type=item,distance=..20]`.
3. **Typing into the game from a script**: keys only reach the window in front. On Windows, focus it with PowerShell (send an Alt key press first, then `SetForegroundWindow` on the `javaw` window), then `SendKeys`. SendKeys treats `~ + ^ % ( ) { }` as special characters, which is one more reason to keep commands in the datapack and only type `/function cap:<scene>`.
4. **Record**: `ffmpeg -f gdigrab -framerate 30 -i title="<exact window title>" -t 10 clip.mp4`. **GIF** under 1 MB: `ffmpeg -i clip.mp4 -vf "fps=15,scale=640:-1:flags=lanczos,palettegen" pal.png`, then `ffmpeg -i clip.mp4 -i pal.png -lavfi "fps=15,scale=640:-1:flags=lanczos[x];[x][1:v]paletteuse" out.gif`.
5. **Screenshots**: F1 hides the HUD, F2 saves to `run/screenshots/`.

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

## Block entities, renderers, projectiles, game tests

Checked on the Puffcap mod (26.3).

**Block entity type:** `Registry.register(BuiltInRegistries.BLOCK_ENTITY_TYPE, id, FabricBlockEntityTypeBuilder.create(MyBE::new, blocks...).build())`; register it after the blocks. The block `implements EntityBlock`; `newBlockEntity(pos, state)` may return `null` for states that don't need one (a lantern that only animates when hanging).

**Block entity renderer (render-state API, like entities):**

```java
BlockEntityRenderers.register(MY_BE, MyRenderer::new);   // client initializer
class MyRenderer implements BlockEntityRenderer<MyBE, MyState> {   // MyState extends BlockEntityRenderState (has lightCoords, blockPos)
    MyRenderer(BlockEntityRendererProvider.Context ctx) { model = new MyModel(ctx.bakeLayer(MyModel.LAYER)); }
    public MyState createRenderState() { return new MyState(); }
    public void extractRenderState(MyBE be, MyState s, float partialTick, Vec3 cam, ModelFeatureRenderer.@Nullable CrumblingOverlay o) {
        BlockEntityRenderer.super.extractRenderState(be, s, partialTick, cam, o);   // then copy what the model needs
    }
    public void submit(MyState s, PoseStack pose, SubmitNodeCollector queue, CameraRenderState cam) {
        pose.pushPose(); pose.translate(0.5, 1.0, 0.5); pose.scale(-1, -1, 1);   // entity-model space: y down
        model.setupAnim(s);
        queue.submitModel(model, s, pose, model.renderType(textureId), s.lightCoords, OverlayTexture.NO_OVERLAY, 0);
        pose.popPose();
    }
}
```

The model `extends Model<MyState>` with `super(root, RenderTypes::entityCutout)` and a `LayerDefinition` (register it with `ModelLayerRegistry`). Its texture uses the unfolded-box layout (`texOffs`), not the block model's per-face UVs, so draw a separate texture. If the block entity draws the block, make that state's JSON model empty (`"elements": []`, keep `particle`). Animate with `level.getGameTime() + partialTick`; `Mth.getSeed(pos)` gives each block its own phase.

**Client particles from a block:** override `animateTick(state, level, pos, random)` and call `level.addParticle(...)`.

**Thrown item:** the entity `extends ThrowableItemProjectile` (package `net.minecraft.world.entity.projectile.throwableitemprojectile`), with constructors `(EntityType, Level)`, `(Level, LivingEntity owner, ItemStack)`, `(Level, x, y, z, ItemStack)`, and overrides `getDefaultItem()` and `onHit` (act only if `level() instanceof ServerLevel`, then `discard()`). Type: `MobCategory.MISC`, `.sized(0.25F, 0.25F).clientTrackingRange(4).updateInterval(10)`. Renderer: `ThrownItemRenderer::new`. The item `implements ProjectileItem`: in `use`, `Projectile.spawnProjectileFromRotation(MyEntity::new, serverLevel, stack, player, 0F, 1.5F, 1F)`, then `stack.consume(1, player)`. `DispenserBlock.registerProjectileBehavior(item)` lets dispensers fire it. For a push, use `mob.push(x, y, z)` (`knockback` now needs a `DamageSource`). For effects, `mob.addEffect(new MobEffectInstance(MobEffects.GLOWING, ticks), source)`.

**Game tests:**

```groovy
fabricApi { configureTests { createSourceSet = true; modId = "<modid>-test"; enableGameTests = true; enableClientGameTests = false; eula = true } }
```

- Put the code in `src/gametest/java` and list the classes under `"fabric-gametest"` in `src/gametest/resources/fabric.mod.json`.
- Write `@GameTest public void name(GameTestHelper helper)` methods, using `net.fabricmc.fabric.api.gametest.v1.GameTest` (it has `maxTicks`, `structure` and other options).
- **`./gradlew build` runs them** (task `runGameTest`), so CI fails when a test fails. The log names only the tests that fail: break one on purpose once to prove yours run.
- The default structure is 8×8×8 of air with **no floor**: place one with `helper.setBlock(x, 0, z, Blocks.STONE)` before spawning mobs.
- Recipes: `helper.getLevel().recipeAccess().getRecipeFor(RecipeType.CRAFTING, CraftingInput.of(w, h, stacks), level)`, then `.get().value().assemble(input)`.
- Saving an entity: `TagValueOutput.createWithContext(ProblemReporter.DISCARDING, level.registryAccess())`, `entity.saveWithoutId(out)`, `out.buildResult()`, then `newEntity.load(TagValueInput.create(ProblemReporter.DISCARDING, level.registryAccess(), tag))`.
- Other helpers: `helper.spawn`, `spawnWithNoFreeWill`, `succeedWhen(() -> ...)`, `assertItemEntityPresent(item, pos, radius)`, `assertValueEqual`, `absoluteVec`.

## Publishing to Modrinth (Minotaur)

Checked with Minotaur 2.10.0 on Gradle 9.8 and Loom 1.19. Modrinth's Gradle plugin uploads the jar, the changelog and the dependencies, and can copy the README to the project page.

```groovy
plugins { id 'com.modrinth.minotaur' version '2.10.0' }

modrinth {
	token = providers.environmentVariable("MODRINTH_TOKEN")
	projectId = "<slug>"                       // the project must exist on modrinth.com first
	versionNumber = project.mod_version
	versionType = "release"
	uploadFile = jar                           // 26.x is unobfuscated: there is no remapJar
	gameVersions = [project.minecraft_version]
	loaders = ["fabric"]
	dependencies { required.project "fabric-api" }
	changelog = providers.provider { /* this version's section of CHANGELOG.md */ }
	syncBodyFrom = providers.provider { file("README.md").text }  // used by modrinthSyncBody
	debugMode = providers.gradleProperty("modrinthDryRun").isPresent()
}
tasks.matching { it.name in ["modrinth", "modrinthSyncBody"] }.configureEach {
	notCompatibleWithConfigurationCache("Minotaur uses Task.project at execution time")
}
```

- **Upload:** `MODRINTH_TOKEN=... ./gradlew modrinth`. **Page body:** `./gradlew modrinthSyncBody`. The `/release` skill runs both.
- **Dry run:** `debugMode = true` prints the JSON it would send and uploads nothing. It still asks for a token, so give it a dummy one in dry-run mode: `modrinth.token = providers.environmentVariable("MODRINTH_TOKEN").orElse("dry-run")`. "Cannot find project with id" in a dry run only means the page doesn't exist yet, or is a draft the dummy token can't see.
- **Configuration cache:** without `notCompatibleWithConfigurationCache`, `gradle.properties` with `org.gradle.configuration-cache=true` reports "invocation of 'Task.project' at execution time is unsupported".
- **Token:** make it at modrinth.com → Settings → Personal access tokens, with scopes *Create versions*, *Write projects* and *Read projects*. Never commit it, and never paste it in a chat.
- **Images in a README synced to Modrinth** need absolute URLs (`https://raw.githubusercontent.com/<owner>/<repo>/main/docs/x.png`). Relative paths only work on GitHub, and raw URLs only load once the repo is public.
- A new project stays a **draft** until you click "Submit for review" on its page. Versions can be uploaded before that.
- **Creating the project from the API** works with the *Create projects* scope: `POST https://api.modrinth.com/v2/project`, multipart with `data` (JSON: `slug`, `title`, `description`, `body`, `categories`, `client_side`, `server_side`, `license_id`, `project_type: "mod"`, `initial_versions: []`, `is_draft: true`) and `icon` (PNG). Gallery: `POST /v2/project/<id>/gallery?ext=png&featured=true&title=...` with the raw image as the body.
- **Don't test a token with `GET /v2/user`.** Without the *Read user data* scope, it answers `invalid_credentials`, the same as a fake token. Test it with the call you actually need.
- **Submitting for review needs the project's "environment"** (the `select_environment` nag), and a token with only the scopes above can't set it: the v3 API refuses it. Set it on the website, on the **version**: *Edit version → Metadata → Environment* (*Client and server*, required on both, for most mods). If Claude wrote much of the mod, turn on *Settings → Disclosures → Contains AI-generated content*. Then click *Submit for review* (review takes up to a week).
