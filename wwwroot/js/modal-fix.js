document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        document.querySelector('#close-success')?.click();
    }
});

document.addEventListener('click', event => {
    if (event.target.classList.contains('success-backdrop')) {
        document.querySelector('#close-success')?.click();
    }
});
