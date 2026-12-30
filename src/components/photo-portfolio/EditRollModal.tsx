import {
	type Photo,
	type Roll,
	useDeleteRoll,
	useModifyPhoto,
	useModifyRoll,
	useRollClearTakenTimes,
	useRollOrCategoryPhotos,
} from "./data.tsx";
import { createEffect, createSignal, onMount } from "solid-js";

function EditBoxRow(props: { starting: string; key: string; id: number }) {
	const [current, setCurrent] = createSignal(props.starting);

	const modifyMutation = useModifyRoll(() => props.id);

	let startingSavedBlur = props.starting;
	function blur() {
		// stop unnecessary submits
		if (current() === startingSavedBlur) return;

		modifyMutation.mutate({ [props.key]: current() });
		startingSavedBlur = current();
	}

	return (
		<div class="photo-sans photo-edit-row">
			{props.key} <input type="text" value={current()} onchange={(e) => setCurrent(e.target.value)} onblur={blur} />
		</div>
	);
}

function EditAreaRow(props: { starting: string; key: string; id: number }) {
	const [current, setCurrent] = createSignal(props.starting);

	const modifyMutation = useModifyRoll(() => props.id);

	let startingSavedBlur = props.starting;
	function blur() {
		// stop unnecessary submits
		if (current() === startingSavedBlur) return;

		modifyMutation.mutate({ [props.key]: current() });
		startingSavedBlur = current();
	}

	return (
		<div style="display: flex; margin: 1rem 0">
			<textarea
				style="flex: 1; height: 10rem"
				value={current()}
				onchange={(e) => setCurrent(e.target.value)}
				onblur={blur}
			/>
		</div>
	);
}

function MassOverrideRow(props: { roll: Roll; key: string }) {
	const [current, setCurrent] = createSignal("");

	const photos = useRollOrCategoryPhotos(
		() => false,
		() => props.roll.id,
	);

	// my god this is so jank but we need to get the query client from solid somehow
	const [modifyPhotoId, setModifyPhotoId] = createSignal<number>(undefined!);
	const modifyQuery = useModifyPhoto(modifyPhotoId);

	function submit() {
		if (!photos.isSuccess) return;

		for (const p of photos.data) {
			const overrides = JSON.parse(p.overrides);

			if (overrides[props.key] === current()) continue;

			if (current()) overrides[props.key] = current();
			else delete overrides[props.key];

			// sure, why not just fire off 2 bjpfpillibon mutations at once
			setModifyPhotoId(p.id);
			modifyQuery.mutate({ overrides: JSON.stringify(overrides) });
		}
	}

	return (
		<div class="photo-sans photo-edit-row">
			<button onclick={submit} disabled={!photos.isSuccess}>
				{props.key}
			</button>
			<input type="text" value={current()} onchange={(e) => setCurrent(e.target.value)} />
		</div>
	);
}

function MassFilmstockRow(props: { roll: Roll; key: keyof Photo }) {
	const [current, setCurrent] = createSignal("");

	const photos = useRollOrCategoryPhotos(
		() => false,
		() => props.roll.id,
	);

	// my god this is so jank but we need to get the query client from solid somehow
	const [modifyPhotoId, setModifyPhotoId] = createSignal<number>(undefined!);
	const modifyQuery = useModifyPhoto(modifyPhotoId);

	function submit() {
		if (!photos.isSuccess) return;

		for (const p of photos.data) {
			if (p[props.key] === current()) continue;

			// sure, why not just fire off 2 bjpfpillibon mutations at once
			setModifyPhotoId(p.id);
			modifyQuery.mutate({ [props.key]: current() });
		}
	}

	return (
		<div class="photo-sans photo-edit-row">
			<button onclick={submit} disabled={!photos.isSuccess}>
				{props.key}
			</button>
			<input type="text" value={current()} onchange={(e) => setCurrent(e.target.value)} />
		</div>
	);
}

export function EditRollModal(props: { isOpen: boolean; onClose: () => void; roll: Roll }) {
	// shut up typescript, you don't know how solid refs work
	let modalEl: HTMLDialogElement = undefined!;

	onMount(() => {
		modalEl.onclose = () => props.onClose();

		createEffect(() => {
			if (props.isOpen) modalEl.showModal();
			else modalEl.close();
		});
	});

	const deleteMutation = useDeleteRoll(() => props.roll.id);
	const removeTimesMutation = useRollClearTakenTimes();

	return (
		<dialog ref={modalEl}>
			<button onclick={props.onClose}>Close</button>
			<EditBoxRow starting={props.roll.dateadded} key="dateadded" id={props.roll.id} />
			<EditBoxRow starting={props.roll.name ?? ""} key="name" id={props.roll.id} />
			<EditAreaRow starting={props.roll.desc ?? ""} key="desc" id={props.roll.id} />

			<div>
				<button onclick={() => deleteMutation.mutate()}>Delete roll</button>

				<button onclick={() => removeTimesMutation.mutate(props.roll.id)}>
					Delete all taken times (this roll was shot on film)
				</button>
			</div>

			<span class="photo-sans" style="margin-top: .5rem; display: inline-block">
				Mass Overrides:
			</span>
			<div style="margin-left: 1.5rem">
				<MassFilmstockRow roll={props.roll} key="film_stock" />
				<MassOverrideRow roll={props.roll} key="make" />
				<MassOverrideRow roll={props.roll} key="cameraModelName" />
				<MassOverrideRow roll={props.roll} key="lensID" />
				<MassOverrideRow roll={props.roll} key="apertureSetting" />
				<MassOverrideRow roll={props.roll} key="focalLength" />
				<MassOverrideRow roll={props.roll} key="iso" />
			</div>
		</dialog>
	);
}
